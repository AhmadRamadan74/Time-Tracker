# Time Tracker API

Fastify + TypeScript REST API for the mobile time clock and the admin dashboard. Supabase provides PostgreSQL, Auth and Storage.

## Setup

Needs Node.js 22+ and a Supabase project.

1. `npm install`
2. Create the database: open the Supabase **SQL Editor** and run each file in [`supabase/migrations`](supabase/migrations) once, in order of their names.
3. In Supabase, under **Authentication**:
   - **Sign In / Providers:** turn off **Confirm email**, so new accounts can log in straight away.
   - **URL Configuration:** add `http://localhost:5173/reset-password` to the redirect URLs, for the password reset email.
   - **Sessions:** set the access token expiry to `36000` seconds, so a login lasts a whole shift.
4. `cp .env.example .env` and fill in the values from **Project Settings → API Keys**.
5. `npm run seed` creates the demo data (safe to run again).
6. `npm run dev` starts the API on http://localhost:3000.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start with reload |
| `npm run build` / `npm start` | Compile and run the production build |
| `npm run seed` | Recreate the demo accounts and their data |
| `npm test` | End-to-end tests against the project in `.env`; removes its own users afterwards |
| `npm run typecheck` | Type check |

## Test credentials

| Role | Email |
| --- | --- |
| Admin | `admin@timetracker.demo` |
| Employee | `employee@timetracker.demo` |

The password is the `SEED_PASSWORD` the database was seeded with.

## Structure

```
src/
  server.ts         Entry point
  build-app.ts      Fastify setup: validation, CORS, rate limit, routes
  auth.ts           JWT check and role guard
  errors.ts         One error format, database errors mapped to HTTP
  supabase.ts       Admin, sign-in and per-user clients
  routes/           auth, employees, shifts, time-entries, reports
supabase/migrations Tables, RLS policies and the hour calculations
scripts/seed.ts     Demo data
test/               End-to-end tests
```

## Design decisions

- **The server owns the clock.** Employees have no write policy on `time_entries` or `breaks`, so even a direct call to Supabase with a valid token cannot forge a time. The API takes the timestamp itself.
- **RLS is the second lock.** Reads and admin writes run with the caller's own JWT, so Postgres enforces access even if a route has a bug. The secret key is used only for clocking, breaks and storage.
- **Hours are calculated once, in SQL.** The `time_entry_details` view feeds the mobile history, the dashboard table and the reports, so the numbers always match.
- **Overlaps are impossible.** Exclusion constraints stop two open entries, double-booked shifts and parallel breaks, also when two requests arrive together.

## Business rules

- Worked time = clock-out − clock-in − breaks. Days and weeks use the `Africa/Cairo` timezone; weeks start on Monday.
- Overtime = time past `weekly_target_hours`, booked on the entry that crosses the target.
- Late = first clock-in of a shift at least one full minute after its planned start.
- Break rules are reported (`missing_break_minutes`), not deducted from the hours.
- Closed entries are `pending` until approved or corrected. A correction needs a note. Open entries add no hours to reports.
- New accounts are always employees. To promote someone, change `profiles.role`; it applies at their next login.

## Endpoints

Send `Authorization: Bearer <access_token>`. Errors are always `{ statusCode, error, message }`. Lists accept `page` and `limit` and return `{ data, page, limit, total }`.

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/forgot-password` | Public |
| GET | `/auth/me` | Signed in |
| PUT | `/auth/me/avatar` (raw JPEG, PNG or WebP body, max 2 MB) | Signed in |
| GET | `/break-rules` | Signed in |
| GET | `/employees` | Admin |
| GET | `/shifts/my?from&to` | Signed in |
| GET | `/shifts?user_id&from&to` | Admin |
| POST, PATCH | `/shifts`, `/shifts/:id` | Admin |
| POST | `/time-entries/clock-in`, `/time-entries/clock-out` | Signed in |
| POST | `/time-entries/:id/breaks` | Own entry |
| PATCH | `/breaks/:id/end` | Own break |
| GET | `/time-entries/my?from&to&status` | Signed in |
| GET | `/time-entries?user_id&from&to&status` | Admin |
| PATCH | `/time-entries/:id`, `/time-entries/:id/approve` | Admin |
| GET | `/reports/summary?from&to&group_by=day\|week\|month&user_id` | Admin |
| GET | `/reports/export` (same filters, CSV) | Admin |

"Admin" means the `admin` or `manager` role. `status` is `open`, `pending`, `approved` or `corrected`.
