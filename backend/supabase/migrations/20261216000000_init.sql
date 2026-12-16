-- Time Tracker schema. Run once on a fresh Supabase project (SQL Editor or `supabase db push`).

create extension if not exists btree_gist with schema extensions;

create type public.user_role as enum ('employee', 'manager', 'admin');
create type public.shift_status as enum ('planned', 'cancelled');
create type public.entry_status as enum ('pending', 'approved', 'corrected');

-- Days and weeks are cut in this timezone. Keep in sync with APP_TIMEZONE in src/config.ts.
create function public.app_timezone() returns text
language sql immutable set search_path = ''
as $$ select 'Africa/Cairo' $$;

-- Tables ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  role public.user_role not null default 'employee',
  weekly_target_hours numeric(4, 1) not null default 40 check (weekly_target_hours between 0 and 168),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  planned_start timestamptz not null,
  planned_end timestamptz not null,
  location text not null,
  status public.shift_status not null default 'planned',
  created_at timestamptz not null default now(),
  constraint shifts_end_after_start check (planned_end > planned_start),
  constraint shifts_no_overlap exclude using gist (
    user_id with =, tstzrange(planned_start, planned_end) with &&
  ) where (status = 'planned')
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  shift_id uuid references public.shifts (id) on delete set null,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  status public.entry_status not null default 'pending',
  corrected_by uuid references public.profiles (id),
  correction_note text,
  created_at timestamptz not null default now(),
  constraint time_entries_out_after_in check (clock_out >= clock_in),
  constraint time_entries_reviewed_is_closed check (status = 'pending' or clock_out is not null),
  constraint time_entries_correction_has_note check (
    status <> 'corrected' or (corrected_by is not null and length(trim(correction_note)) > 0)
  ),
  -- An open entry has no upper bound, so this also guarantees one open entry per employee.
  constraint time_entries_no_overlap exclude using gist (
    user_id with =, tstzrange(clock_in, clock_out) with &&
  )
);
create index time_entries_clock_in_idx on public.time_entries (clock_in desc);
create index time_entries_shift_idx on public.time_entries (shift_id);

create table public.breaks (
  id uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  start_at timestamptz not null default now(),
  end_at timestamptz,
  constraint breaks_end_after_start check (end_at >= start_at),
  -- Same trick: no overlapping breaks, and one running break per entry.
  constraint breaks_no_overlap exclude using gist (
    time_entry_id with =, tstzrange(start_at, end_at) with &&
  )
);

create table public.break_rules (
  id uuid primary key default gen_random_uuid(),
  min_work_minutes integer not null unique check (min_work_minutes > 0),
  required_break_minutes integer not null check (required_break_minutes > 0)
);
insert into public.break_rules (min_work_minutes, required_break_minutes) values (360, 30);

-- Triggers -------------------------------------------------------------------

-- Every new auth user gets an employee profile. The role never comes from user input.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'New employee'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- profiles.role is the source of truth; copy it into app_metadata so the JWT carries a role claim.
create function public.sync_role_claim() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', new.role)
  where id = new.id;
  return new;
end $$;
create trigger on_role_changed after update of role on public.profiles
  for each row execute function public.sync_role_claim();

-- Closing an entry (clock-out or correction) ends its running break in the same transaction.
create function public.end_running_break() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.breaks
  set end_at = greatest(start_at, new.clock_out)
  where time_entry_id = new.id and end_at is null;
  return new;
end $$;
create trigger on_entry_closed after update of clock_out on public.time_entries
  for each row when (new.clock_out is not null) execute function public.end_running_break();

-- Views: all hour calculations live here, so every list and report agrees ----

create view public.shift_details with (security_invoker = true) as
select s.*, p.name as employee_name,
  (s.planned_start at time zone public.app_timezone())::date as shift_date
from public.shifts s
join public.profiles p on p.id = s.user_id;

-- shortcut: windows run over all entries the caller can see, add a date-bounded function past ~100k entries
create view public.time_entry_details with (security_invoker = true) as
with break_totals as (
  select b.time_entry_id,
    jsonb_agg(jsonb_build_object('id', b.id, 'start_at', b.start_at, 'end_at', b.end_at) order by b.start_at) as breaks,
    -- Only count break time inside the entry: a correction can move clock_in / clock_out.
    sum(greatest(0, extract(epoch from
      least(coalesce(b.end_at, now()), coalesce(e.clock_out, now())) - greatest(b.start_at, e.clock_in)
    ))) as break_seconds
  from public.breaks b
  join public.time_entries e on e.id = b.time_entry_id
  group by b.time_entry_id
), base as (
  select e.*, p.name as employee_name, p.weekly_target_hours,
    s.planned_start, s.planned_end, s.location,
    (e.clock_in at time zone public.app_timezone())::date as work_date,
    coalesce(bt.breaks, '[]'::jsonb) as breaks,
    round(coalesce(bt.break_seconds, 0) / 60)::integer as break_minutes,
    round((extract(epoch from e.clock_out - e.clock_in) - coalesce(bt.break_seconds, 0)) / 60)::integer as worked_minutes,
    -- Coming back to the same shift later in the day is not a late arrival.
    case when row_number() over (partition by e.shift_id order by e.clock_in) = 1 and s.status = 'planned'
      then greatest(0, floor(extract(epoch from e.clock_in - s.planned_start) / 60))::integer
      else 0 end as late_minutes
  from public.time_entries e
  join public.profiles p on p.id = e.user_id
  left join public.shifts s on s.id = e.shift_id
  left join break_totals bt on bt.time_entry_id = e.id
)
select base.*,
  -- Overtime = minutes past the weekly target (weeks start Monday), booked on the entry that crosses it.
  greatest(0, least(worked_minutes,
    sum(worked_minutes) over (
      partition by user_id, date_trunc('week', work_date::timestamp) order by clock_in, id
    ) - weekly_target_hours * 60
  ))::integer as overtime_minutes,
  greatest(0, coalesce((
    select max(r.required_break_minutes) from public.break_rules r where r.min_work_minutes < worked_minutes
  ), 0) - break_minutes)::integer as missing_break_minutes
from base;

-- Open entries count as an entry (and may be late) but add no hours until they are closed.
create function public.report_summary(
  p_from date, p_to date, p_group_by text, p_user_id uuid default null
) returns table (
  period date, user_id uuid, employee_name text, entries integer,
  worked_minutes integer, break_minutes integer, overtime_minutes integer, late_arrivals integer
)
language sql stable set search_path = ''
as $$
  select date_trunc(p_group_by, d.work_date::timestamp)::date, d.user_id, d.employee_name,
    count(*)::integer,
    coalesce(sum(d.worked_minutes), 0)::integer,
    coalesce(sum(d.break_minutes) filter (where d.clock_out is not null), 0)::integer,
    coalesce(sum(d.overtime_minutes) filter (where d.clock_out is not null), 0)::integer,
    (count(*) filter (where d.late_minutes > 0))::integer
  from public.time_entry_details d
  where d.work_date between p_from and p_to
    and (p_user_id is null or d.user_id = p_user_id)
  group by 1, 2, 3
  order by 1, 3, 2
$$;

-- Access control -------------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable set search_path = ''
as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' in ('admin', 'manager'), false) $$;

alter table public.profiles enable row level security;
alter table public.shifts enable row level security;
alter table public.time_entries enable row level security;
alter table public.breaks enable row level security;
alter table public.break_rules enable row level security;

create policy "read own profile or all as admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "read own shifts or all as admin" on public.shifts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admin creates shifts" on public.shifts for insert to authenticated
  with check ((select public.is_admin()));
create policy "admin updates shifts" on public.shifts for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read own entries or all as admin" on public.time_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admin reviews entries" on public.time_entries for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- The subquery runs under the time_entries policy, so visibility follows the entry.
create policy "read breaks of visible entries" on public.breaks for select to authenticated
  using (exists (select 1 from public.time_entries e where e.id = time_entry_id));

create policy "everyone reads break rules" on public.break_rules for select to authenticated using (true);

-- Employees get no write access at all: clocking goes through the API, which sets the timestamps.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to authenticated, service_role;
grant select on all tables in schema public to authenticated;
grant insert, update on public.shifts to authenticated;
grant update (clock_in, clock_out, status, corrected_by, correction_note) on public.time_entries to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function public.app_timezone(), public.is_admin(),
  public.report_summary(date, date, text, uuid) to authenticated, service_role;

-- Storage (only the API writes, using the secret key) --------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('exports', 'exports', false, 10485760, array['text/csv']);
