# Time Tracker mobile app

Expo (SDK 58) + React Native + TypeScript app for employees: clock in and out, take breaks, see shifts and past hours.

## Quick start with the deployed API

Needs only Node.js 22+ and Expo Go on a phone in the same Wi-Fi as the computer. From the repository root:

```bash
cd mobile
npm install
echo "EXPO_PUBLIC_API_URL=https://time-tracker-lyart-one.vercel.app" > .env
npx expo start
```

Scan the QR code and log in with `employee@timetracker.demo`. The password is sent with the submission. Use a phone here: the deployed API does not accept the browser preview.

## Setup with a local API

Needs Node.js 22+ and the [API](../backend) running on the same computer. Remove `mobile/.env` if you made it for the quick start.

1. `npm install`
2. Start the API in another terminal: `cd ../backend && npm run dev`
3. `npx expo start`

**On a phone:** install Expo Go, join the same Wi-Fi as the computer, and scan the QR code.
**In a browser:** press `w` in the Expo terminal. This is a development preview; the phone is the real target.

The app finds the API by itself on port 3000 of the computer running Expo. To use another API, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`.

Log in with `employee@timetracker.demo` and the `SEED_PASSWORD` of the backend, or register a new account.

| Command | Purpose |
| --- | --- |
| `npx expo start` | Start the development server |
| `npm test` | Unit tests for the time and break-rule helpers |
| `npm run typecheck` | Type check |

## Structure

```
src/
  app/(auth)/    Login, register, forgot password
  app/(tabs)/    Clock, Shifts, History, Profile
  components/    Shared UI, clock dial, bottom sheet
  lib/           API client, session, queries, time helpers, theme
```

## Design decisions

- **The phone never sends a time.** The running timer is only a display, calculated from the server's `clock_in`. It stays right after the app is closed or the phone restarts.
- **The token lives in SecureStore.** When it expires, the app logs out by itself and says why.
- **One source of data.** TanStack Query caches every request; each clock action reloads the entries, so Clock and History always agree.
- **Light and dark** follow the phone's setting.
