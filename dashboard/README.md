# Time Tracker dashboard

React (Vite) + TypeScript + Tailwind CSS dashboard for managers and admins: see who is working, review time entries, plan shifts and export reports.

## Setup

Needs Node.js 22+ and the [API](../backend) running.

1. `npm install`
2. `cp .env.example .env` and fill in the Supabase URL and publishable key (the same as in `backend/.env`).
3. `npm run dev` starts the dashboard on http://localhost:5173.

Log in with `admin@timetracker.demo` and the `SEED_PASSWORD` of the backend. Employee accounts are turned away.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type check and production build |
| `npm test` | Unit tests for the time helpers |

## Pages

- **Dashboard:** clocked in now, hours and overtime this week, late arrivals today, a live board of who is working, and entries waiting for review.
- **Time entries:** filter by employee, date and status; approve, or correct the times with a mandatory reason.
- **Shifts:** weekly planner; click a free day to plan, click a shift to edit or cancel it.
- **Reports:** hours per day, week or month with overtime and late arrivals, as chart, table and CSV.
- **Reset password:** target of the reset email, also for mobile users.

## Structure

```
src/
  pages/        One file per page
  components/   Layout, dialogs, chart, shared UI
  lib/          API client, session, queries, time helpers, Supabase client
```

## Design decisions

- **All data goes through the API.** Supabase is used directly for two things only: the live board and password recovery.
- **Live updates only say "something changed".** The page then reloads through the API, so the numbers are always the calculated ones. Without a live connection it refreshes every 30 seconds.
- **Times are shown and edited in the company timezone** (`Africa/Cairo`), whatever the computer is set to.
- **Entry filters live in the URL,** so a filtered list survives a reload and can be shared.
- **Light and dark** follow the system setting.
