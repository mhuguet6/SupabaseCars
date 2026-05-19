# Race Telemetry Garage

A learning project: a personal racing telemetry dashboard built with Next.js, Supabase, and shadcn/ui. You sign in, build a garage of cars, create sessions at a track, enter lap times, and visualize the results.

This README is updated as each phase ships. **Current phase: 2 — Garage CRUD.**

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
   - [`supabase/migrations/0001_init_auth.sql`](./supabase/migrations/0001_init_auth.sql) — `profiles` table + trigger
   - [`supabase/migrations/0002_garage.sql`](./supabase/migrations/0002_garage.sql) — `cars` table + RLS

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

## Phase 2 smoke checklist (garage CRUD)

- [ ] `/garage` shows an empty state with an "Add your first car" button.
- [ ] Adding a car (name only) succeeds and the car appears on the grid.
- [ ] Adding a car with manufacturer / model / year / notes saves all fields.
- [ ] Year outside 1900–next-year is rejected by the form.
- [ ] Clicking a car opens `/garage/[carId]` with the details.
- [ ] Editing a car updates the grid after save.
- [ ] Deleting a car (with the confirmation dialog) removes it.
- [ ] In an incognito window, sign up a second account → the new account sees an empty garage (RLS proof).
- [ ] In Supabase SQL editor, `select count(*) from cars;` returns the total across both users (you're using the admin view there, which bypasses RLS).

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
  migrations/
    0001_init_auth.sql
    0002_garage.sql
```

## What's next

- **Phase 3 — Sessions** (track / weather / tire compound, seeded reference data).
- **Phase 4 — Laps + Sectors + Stats + Charts.**
- **Phase 5 — Fake telemetry generator.**
- **Phase 6 — CSV upload.**
- **Phase 7 — Supabase Realtime.**
