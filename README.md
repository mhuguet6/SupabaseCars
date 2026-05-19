# Race Telemetry Garage

A learning project: a personal racing telemetry dashboard built with Next.js, Supabase, and shadcn/ui. You sign in, build a garage of cars, create sessions at a track, enter lap times, and visualize the results.

This README is updated as each phase ships. **Current phase: 7 — Realtime.**

## Stack

- **Next.js 16** (App Router) + **TypeScript** (strict) + **Tailwind CSS 4**
- **Supabase** — Postgres + Auth + RLS (later: Realtime + Storage)
- **shadcn/ui** components, **Recharts** (Phase 4+), **Zod** + **react-hook-form**
- Node 20+, npm

## First-time setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Fill in `.env.local`**

   Copy your Supabase project URL and **anon** public key from
   [Settings → API](https://app.supabase.com/project/_/settings/api)
   into `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

3. **Run migrations in order**

   Open the Supabase **SQL Editor** and run, in order, the contents of:
   - [`supabase/migrations/0001_init_auth.sql`](./supabase/migrations/0001_init_auth.sql) — `profiles` + trigger
   - [`supabase/migrations/0002_garage.sql`](./supabase/migrations/0002_garage.sql) — `cars` + RLS
   - [`supabase/migrations/0003_require_car_model.sql`](./supabase/migrations/0003_require_car_model.sql) — make `cars.model` NOT NULL
   - [`supabase/migrations/0004_car_extra_fields.sql`](./supabase/migrations/0004_car_extra_fields.sql) — color, category, drivetrain, power, weight
   - [`supabase/migrations/0005_sessions.sql`](./supabase/migrations/0005_sessions.sql) — `tracks`, `tire_compounds`, `sessions` + enums + RLS
   - [`supabase/migrations/0006_laps_sectors.sql`](./supabase/migrations/0006_laps_sectors.sql) — `laps` + `sectors` + RLS
   - [`supabase/migrations/0007_telemetry.sql`](./supabase/migrations/0007_telemetry.sql) — `telemetry_samples` (time-series) + RLS
   - [`supabase/migrations/0008_realtime.sql`](./supabase/migrations/0008_realtime.sql) — enable realtime publication for `laps` + `sectors`

   Then run the seeds (one-time, in order):
   - [`supabase/seeds/0002_tracks_compounds.sql`](./supabase/seeds/0002_tracks_compounds.sql) — reference data
   - [`supabase/seeds/0001_my_cars.sql`](./supabase/seeds/0001_my_cars.sql) — your personal car list (optional)

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>.

## Phase 1 smoke checklist (auth + shell)

- [x] Visiting `/` while logged out redirects to `/login`.
- [x] Signing up lands you on `/garage` and shows your name in the sidebar footer.
- [x] `select * from profiles;` shows your row.
- [x] Log out / log back in works.

## Phase 2 smoke checklist (garage CRUD) — done

- [x] Adding a car with required + optional fields works.
- [x] Form validation rejects out-of-range year, missing name/model.
- [x] Editing and deleting cars works.
- [x] Second account in incognito sees an empty garage (RLS proof).

## Phase 3 smoke checklist (sessions) — done

- [x] Creating, editing, deleting sessions works; reference dropdowns populated.

## Phase 7 smoke checklist (realtime)

- [ ] After running `0008_realtime.sql`, open a session page → look for a "Live" badge above the KPI strip (green dot pulses).
- [ ] Open the **same** session in a second browser tab (or a second window).
- [ ] In tab A, add a lap via the quick-add row.
- [ ] Within ~1 second, tab B's KPI grid, charts, and lap table update with the new lap **without any page reload**.
- [ ] Mark a lap invalid in tab A → tab B's row greys out live; best/average update if it was the previous best.
- [ ] Delete a lap in tab A → it disappears from tab B's table and charts live.
- [ ] In an incognito window logged in as a *different* user (RLS proof), open any of your session URLs → you get a 404 / login redirect; you never see another user's realtime events.

## Phase 6 smoke checklist (CSV upload)

- [ ] Telemetry page shows a "sample format" link → downloads `sample-telemetry.csv`.
- [ ] With a lap selected that has NO telemetry, "Upload CSV" is enabled.
- [ ] Uploading the sample CSV inserts ~21 samples (toast confirms count).
- [ ] After upload, the charts render for that lap.
- [ ] Uploading the same CSV again returns 409 with "Delete telemetry first".
- [ ] Editing the sample CSV to break a header (rename t_ms → t) → upload returns 400 with a clear error.
- [ ] A row with `throttle_pct=150` is rejected with a row-numbered error.
- [ ] `npm test` passes (39 tests).

## Phase 5 smoke checklist (fake telemetry)

- [ ] After running `0007_telemetry.sql`, open any session → click "Telemetry" in the header.
- [ ] Empty-state shows; click "Generate telemetry" → toast says "Generated ~14000 samples for 8 laps".
- [ ] Lap selector appears; defaults to the best lap.
- [ ] Four charts render: speed (area), throttle+brake (stacked step), RPM+gear (composed dual-axis), tire temps (4 lines).
- [ ] Switching laps in the selector updates the URL (`?lapId=...`) and re-renders the charts.
- [ ] Throttle and brake are never both nonzero at the same X position.
- [ ] Tire temps drift up across the lap (~70 → ~95°C).
- [ ] "Delete telemetry" button removes everything; "Generate" re-creates it idempotently.

## Phase 4 smoke checklist (laps + stats + charts)

- [ ] On a session page, the lap quick-add accepts `1:23.456` and per-sector times like `28.123`.
- [ ] Adding a lap clears the form and shows the lap in the table.
- [ ] KPI cards update: best lap turns purple, average reflects the new lap, last lap shows a `Δ` gap to best.
- [ ] After 2+ laps, the lap-progression line chart appears with a dashed best-lap reference.
- [ ] If you enter sector times, the sector chart shows per-lap bars; personal-best sectors are purple.
- [ ] Marking a lap invalid (minus-circle icon) greys it out, removes it from best/average, but keeps it on the chart.
- [ ] Deleting a lap removes it from the table and the charts.
- [ ] `npm test` passes (22 tests).

## Phase 3 smoke checklist (sessions)

- [ ] `/sessions` shows an empty state.
- [ ] On a car detail page, the "Sessions" section shows "No sessions yet" plus a "New session" button.
- [ ] Clicking "New session" from a car pre-fills that car in the form.
- [ ] Track and tire compound dropdowns are populated from seeded data.
- [ ] Creating a session redirects to `/sessions/[id]` and shows the weather badge + compound badge + temps.
- [ ] The same session appears on `/sessions` and on the original car's detail page.
- [ ] Editing a session (e.g. change weather) updates everywhere after save.
- [ ] Deleting a session removes it and sends you back to the car detail page.
- [ ] In Supabase SQL editor: `select count(*) from sessions;` matches what you see in the app.

## Project structure

```
src/
  app/
    layout.tsx                 # root: fonts, dark theme, TooltipProvider, Toaster
    page.tsx                   # /  → redirects based on auth state
    (auth)/
      layout.tsx               # centered card shell
      actions.ts               # loginAction / signupAction / logoutAction
      login/page.tsx
      signup/page.tsx
    (dashboard)/
      layout.tsx               # protected: sidebar + sidebar-inset
      garage/
        page.tsx               # grid of cars + add button
        actions.ts             # createCarAction / updateCarAction / deleteCarAction
        new/page.tsx
        [carId]/
          page.tsx             # car detail (sessions placeholder)
          edit/page.tsx
  components/
    layout/                    # AppSidebar, NavUser, TopBar
    garage/                    # CarForm, CarCard, CarDeleteButton
    ui/                        # shadcn primitives
  lib/
    supabase/                  # client.ts, server.ts, middleware.ts
    validation/                # auth.ts, car.ts
    utils.ts
  types/domain.ts              # hand-written app types (Car, etc.)
  middleware.ts                # refreshes Supabase session on every request
supabase/
  migrations/                  # schema changes, run in numeric order
  seeds/                       # one-time data inserts
```

## What's next

All seven planned phases shipped. Possible follow-ups:
- Deploy to Vercel.
- `npx supabase gen types typescript` for fully-typed DB queries.
- Add telemetry for the realtime story (currently only laps/sectors stream live).
- Track records leaderboard across cars + sessions.
(All future phases listed at top of "What's next".)
