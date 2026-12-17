# Switchback — Booking Workspace

A Next.js (App Router) + React + strict TypeScript app for managing
bookings across six cycling tours, using the supplied mock API as its
backend.

- **How to use the app:** Overview for demand at a glance → Bookings to
  find a guest (search, status/tour filters, sort, paging — all in the URL)
  → click any row for details → **+ New booking** to reserve seats.
  New bookings start as Pending and hold their seats; the form blocks
  overbooking a tour (e.g. Dolomites has 3 spots left on a fresh start).

---

## Run it on your machine

You need **two terminals**: one runs the data service (mock API), the
other runs the app. The app is useless without the API — pages will show
load errors until both are running.

### Prerequisites

- **Node.js 20 or newer** — check with `node -v`. (`npm` comes with Node.)
- Ports **4317** (API) and **3000** (app) free, or use the alternatives in
  [Port already in use?](#port-already-in-use)

### Step 1 — Get the code and go into the folder

First get the project onto your machine — either unzip the shared zip, or
clone the repository:

```sh
git clone <repository-url>    # if you received a zip instead, unzip it
```

Then **move into the folder you just cloned/unzipped** — this is the folder
containing this README, `package.json` and `mock-api.mjs` (its name depends
on how you got the code, e.g. `Switchback` or `SwitchBack`):

```sh
cd SwitchBack    # ← checkout / enter the cloned folder FIRST
```

> ⚠️ Every step below assumes you are inside that folder. If a command
> says "file not found" (e.g. `mock-api.mjs`), you're probably still in
> your home/downloads directory — run `pwd` and `ls`; you should see
> `package.json` and `mock-api.mjs` listed. `cd` into the project folder
> and try again. Open **both** terminals inside this folder too.

### Step 2 — Start the API (Terminal 1)

The API is a single dependency-free Node file that was supplied with the
exercise (`mock-api.mjs` + `seed.json`). No install step needed for it.

```sh
node mock-api.mjs
# Switchback ready at http://127.0.0.1:4317
```

Or equivalently: `npm run api`

**Check it's alive** in your browser (or `curl http://127.0.0.1:4317/health`):
you should see `{"ok":true}`.

### Step 3 — Start the app (Terminal 2)

First time only — install dependencies and create your env file:

```sh
npm install
cp .env.example .env.local
```

> Windows (PowerShell/CMD): `copy .env.example .env.local` instead of `cp`.
> `.env.local` contains one setting:
> `NEXT_PUBLIC_API_URL=http://127.0.0.1:4317` — leave it as-is unless you
> changed the API port (see below).

Then start the dev server:

```sh
npm run dev
```

**Open http://localhost:3000** — you should see the Overview
("Good morning, Luca", 24 bookings this week, +100%).

### Check it works (30-second smoke test)

1. Overview shows the Dolomites hero and 24 / +100% activity.
2. **Bookings** shows 36 bookings, Maya Chen first.
3. Click **+ New booking**, pick **4 riders** on Dolomites → capacity
   error blocks you (only 3 spots left). Pick **2**, fill name/email,
   submit → green banner *"Booking SB-1085 created"*, new row on top.
4. To reset the demo data any time:
   `curl -X POST http://127.0.0.1:4317/demo/reset`

### Production mode (optional)

```sh
npm run build
npm run start       # serves http://localhost:3000
```

---

## Port already in use?

**API port (4317 busy):**

```sh
PORT=4380 node mock-api.mjs                     # terminal 1
# then in .env.local change the line to:
# NEXT_PUBLIC_API_URL=http://127.0.0.1:4380
# and restart the app (terminal 2) - env values are read at startup
```

**App port (3000 busy):**

```sh
npm run dev -- --port 3001     # then open http://localhost:3001
```

## Troubleshooting

| Symptom | Likely cause & fix |
| --- | --- |
| Pages show "Couldn't load bookings" / "Something went wrong" | API isn't running — start Terminal 1 (`node mock-api.mjs`) and click **Try again**. |
| `EADDRINUSE` on startup | Port in use — use the alternatives under [Port already in use?](#port-already-in-use). |
| Changed `.env.local` but nothing changed | Env is read when the app starts — restart the dev server. |
| `npm install` errors / weird build errors | Check `node -v` is ≥ 20, delete `node_modules` + `package-lock.json` is **not** needed — just re-run `npm install` (the lockfile pins exact versions). |
| Data looks edited from earlier testing | Reset it: `curl -X POST http://127.0.0.1:4317/demo/reset` (the API holds data in memory only). |

## Commands

| Command | What it does |
| --- | --- |
| `npm run api` | Start the supplied mock API (port 4317) |
| `npm run dev` | App in development mode (http://localhost:3000) |
| `npm run build` / `npm run start` | Production build / serve |
| `npm test` | Automated tests — 29 passing (race handling, clear filters, search-scoped tab counts, create success/failure paths, activity maths, validation) |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |

## Project structure

```
mock-api.mjs, seed.json     Supplied API fixture (data lives here, in memory)
public/                     Tour photos + logo (from the supplied assets)
src/app/                    Routes: / overview, /bookings, /tours,
                            booking detail & new-booking pages, plus
                            @modal drawer routes
src/components/             UI components (bookings, tours, overview, layout)
src/lib/                    Typed API client, URL helpers, validation, formatting
tests/                      Vitest test suite
```

All data is fictional fixture data served by the local API; nothing is
stored in the app itself, and restarting the API resets it to the
original 36 bookings.
