# Time Tracker

A mobile time clock, a REST API and an admin dashboard, working as one system. Employees clock in, take breaks and see their hours on the phone. Managers plan shifts, review time entries and export reports on the web.

**[Live dashboard](https://ahmadramadan74.github.io/Time-Tracker/)** · **[Watch the videos](https://drive.google.com/drive/folders/1dCBFTNvetOD-0bpNAyvsSo9wV6Elmz9k)**

The live dashboard uses the deployed API and the demo data. Log in with the admin account below.

## Videos

Both are in the [Google Drive folder](https://drive.google.com/drive/folders/1dCBFTNvetOD-0bpNAyvsSo9wV6Elmz9k):

1. **Walkthrough:** the mobile app, the dashboard, the code structure and one technical decision.
2. **Strength Showcase:** my chosen area is the **Dashboard**.

## Test accounts

| Role | Email | Use it in |
| --- | --- | --- |
| Admin | `admin@timetracker.demo` | Dashboard |
| Employee | `employee@timetracker.demo` | Mobile app |

The password for the live dashboard is sent with the submission. In your own setup it is the `SEED_PASSWORD` from `backend/.env`.

## Try the mobile app

The app can use the deployed API, so it needs no backend or Supabase setup. With Node.js 22+ and the Expo Go app on a phone in the same Wi-Fi as the computer:

```bash
cd mobile
npm install
echo "EXPO_PUBLIC_API_URL=https://time-tracker-lyart-one.vercel.app" > .env
npx expo start
```

Scan the QR code with Expo Go and log in with the employee account. Every clock-in also shows up on the [live dashboard](https://ahmadramadan74.github.io/Time-Tracker/).

## Projects

| Folder | What it is | Stack |
| --- | --- | --- |
| [`mobile`](mobile/README.md) | Employee app | Expo, React Native, TypeScript |
| [`backend`](backend/README.md) | REST API, database and seed data | Node.js, Fastify, Zod, Supabase, TypeScript |
| [`dashboard`](dashboard/README.md) | Admin and manager website | React (Vite), Tailwind CSS, TypeScript |

```
Mobile app ──┐
             ├──► Fastify API ──► Supabase (PostgreSQL, Auth, Storage)
Dashboard ───┘
```

## Features

**Mobile app**
- Login, registration and password reset; the token is kept in SecureStore and the app logs out when it expires
- Clock in and out with a live timer, next to today's planned shift
- Breaks with their own timer, and a warning when the required break is missing
- Upcoming shifts, and past hours with overtime and status

**Dashboard**
- Who is working now, hours and overtime this week, late arrivals today
- Time entries with filters; approve, or correct the times with a mandatory note
- Weekly shift planner
- Reports per day, week or month, with CSV export

**Extras**
- Live "who is clocked in" board with Supabase Realtime
- Light and dark theme in both apps

## Run it locally

Needs Node.js 22+ and a free Supabase project.

1. **Backend first:** follow the [backend setup](backend/README.md#setup). It creates the database and the demo data: 5 employees with 2 weeks of shifts and entries, including overtime and late arrivals.
2. **Dashboard:** follow the [dashboard setup](dashboard/README.md#setup), then open http://localhost:5173.
3. **Mobile app:** follow the [mobile setup](mobile/README.md#setup-with-a-local-api), then scan the QR code with Expo Go.

Each project has an `.env.example` that lists its settings.

## Key technical decisions

- **The server owns the clock.** The phone never sends a time, so an employee cannot change it.
- **Hours are calculated once, in SQL.** The mobile app, the dashboard and the reports read the same view, so their numbers always match.
- **Access is checked twice.** The API checks the role, and Supabase Row Level Security checks it again in the database.

More in each project's README.

## Deployment

- **Dashboard:** GitHub Pages. [`pages.yml`](.github/workflows/pages.yml) builds and publishes it on every push to `main`.
- **API:** Vercel, with `backend` as the root folder and [`vercel.json`](backend/vercel.json) for its settings. Its secrets are set on Vercel and are never in this repository.
