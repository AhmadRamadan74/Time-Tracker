-- Lets the dashboard listen for clock and break changes. RLS still applies: only admins receive other people's rows.
alter publication supabase_realtime add table public.time_entries, public.breaks;
