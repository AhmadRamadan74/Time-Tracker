# Time Tracker

A mobile time clock, a REST API and an admin dashboard, working as one system.

| Part | Stack | Details |
| --- | --- | --- |
| [`backend`](backend) | Node.js, Fastify, TypeScript, Supabase | [README](backend/README.md) |
| [`mobile`](mobile) | Expo, React Native, TypeScript | [README](mobile/README.md) |
| [`dashboard`](dashboard) | React (Vite), TypeScript, Tailwind CSS | [README](dashboard/README.md) |

```
Mobile app ──┐
             ├──► Fastify API ──► Supabase (PostgreSQL, Auth, Storage)
Dashboard ───┘
```

Set up the backend first, then start the mobile app and the dashboard. Each README has the steps.

## Videos

[Watch both videos on Google Drive](https://drive.google.com/drive/folders/1dCBFTNvetOD-0bpNAyvsSo9wV6Elmz9k)

- **Walkthrough**: the mobile app, the dashboard and the code structure.
- **Strength Showcase**: Dashboard.

## Test accounts

`npm run seed` in `backend` creates one admin, `admin@timetracker.demo`, and five employees, such as `employee@timetracker.demo`. The password is the `SEED_PASSWORD` you set in `backend/.env`.
