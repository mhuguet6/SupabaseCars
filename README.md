# Race Telemetry Garage

A learning project: a personal racing telemetry dashboard built with Next.js, Supabase, and shadcn/ui. You sign in, build a garage of cars, create sessions at a track, enter lap times, and visualize the results.

This README is updated as each phase ships. **Current phase: 1 — Project + Auth + Layout.**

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

3. **Run the Phase 1 migration**

   Open the Supabase **SQL Editor** and run the contents of
   [`supabase/migrations/0001_init_auth.sql`](./supabase/migrations/0001_init_auth.sql).
   It creates the `profiles` table, RLS policies, and a trigger that auto-creates a profile row when someone signs up.

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>.

## Phase 1 smoke checklist

After signing up your first user, walk through this list manually:

- [ ] Visiting `/` while logged out redirects to `/login`.
- [ ] Visiting `/garage` while logged out redirects to `/login?redirectTo=/garage`.
- [ ] Signing up with a new email lands you on `/garage` and shows your email in the sidebar footer.
- [ ] In the Supabase dashboard → **Authentication** → **Users**, your user appears.
- [ ] In the **SQL Editor**, `select * from profiles;` shows one row with your `display_name`.
- [ ] Logging out from the sidebar dropdown sends you back to `/login`.
- [ ] Logging back in works and persists across a page refresh.

If any of those fail, check that `.env.local` matches your Supabase project and that the migration ran without errors.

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
      garage/page.tsx          # empty state (Phase 2 will populate it)
  components/
    layout/                    # AppSidebar, NavUser, TopBar
    ui/                        # shadcn primitives
  lib/
    supabase/                  # client.ts, server.ts, middleware.ts
    validation/auth.ts         # zod schemas
    utils.ts
  middleware.ts                # refreshes Supabase session on every request
supabase/
  migrations/
    0001_init_auth.sql
```

## What's next

- **Phase 2 — Garage CRUD:** add/edit/delete cars, RLS-scoped per user.
- **Phase 3 — Sessions** (track / weather / tire compound, seeded reference data).
- **Phase 4 — Laps + Sectors + Stats + Charts.**
- **Phase 5 — Fake telemetry generator.**
- **Phase 6 — CSV upload.**
- **Phase 7 — Supabase Realtime.**
