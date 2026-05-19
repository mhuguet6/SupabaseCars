# Race Telemetry Garage

A personal racing telemetry dashboard built as a learning project. Track your cars, log sessions at real tracks, enter lap and sector times, visualize stats and charts, generate or upload telemetry traces, and get insights on which car to take to which circuit.

Built phase-by-phase to learn **Next.js (App Router), TypeScript, Supabase (Postgres + Auth + RLS + Realtime), Tailwind 4, shadcn/ui, Recharts, Zod, react-hook-form, Vitest**, and the general "modern full-stack web" workflow.

**Repository:** https://github.com/mhuguet6/SupabaseCars

---

## What you can do in the app

| Area | What it does |
|---|---|
| **Garage** | Add cars with manufacturer, model, year, color, category, drivetrain, power (hp), weight (kg), notes. Power-to-weight derived automatically. |
| **Sessions** | Start a session at any of 29 seeded tracks (F1 calendar + Nordschleife, Bathurst, Laguna Seca, Le Mans, Daytona). Pick session type, weather, tire compound, temps. |
| **Laps** | Quick-add laps with `1:23.456` time format + per-sector times + top speed. Mark invalid, delete, all live. |
| **Stats** | KPI strip: best, average, last lap with `Δ` to best, top speed, consistency %, theoretical best (sum of personal-best sectors). |
| **Charts** | Lap progression line chart with best-lap reference; sector comparison bar chart with PB highlighting; speed/throttle-brake/RPM-gear/tire-temp telemetry charts. |
| **Telemetry** | Either click "Generate" to synthesize 20 Hz trace per lap, or **upload your own CSV**. Overlay two laps to see exactly where one is gaining on the other (X axis = % of lap, so different-duration laps align). |
| **Records** | All-time best per track across your garage, per-car best at each track with gap-to-overall. |
| **Track insights** | Profile each track ("Power-to-weight matters here", "Tight & technical") from your actual data via Pearson correlation. Recommends cars from your garage to try based on which spec correlates strongest with speed at that track. |
| **Goals** | Set a target lap time per (car, track). Badge on the session page shows progress: "0.4s away" or "✓ Goal hit on Lap 7". |
| **Realtime** | Two browser tabs on the same session stay in sync — add a lap in one, the other's KPIs/charts/table update without reload. |
| **Settings** | Update display name, send password-reset email, sign out, switch theme (light/dark/system). |

---

## Tech stack

- **Next.js 16** (App Router, server components + client islands)
- **TypeScript** (strict)
- **Tailwind CSS 4** (CSS-first config in `globals.css`)
- **shadcn/ui** components (built on `@base-ui/react`)
- **Supabase**: Postgres, Auth, RLS, Realtime publications
- **Recharts** for all charts
- **Zod** + **react-hook-form** for forms
- **PapaParse** for CSV ingest
- **next-themes** for theme toggle
- **Vitest** for unit tests (47 tests across format, stats, generator, CSV parser, insights)
- **Node 20+**, npm

---

## Quickstart

```bash
npm install
```

Copy your Supabase credentials into `.env.local` (gitignored):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...   # safe for client, RLS gates everything
```

Run **all migrations** in order in the Supabase SQL Editor:

| # | File | What it creates |
|---|---|---|
| 0001 | `init_auth.sql` | `profiles` table + auto-create trigger on signup |
| 0002 | `garage.sql` | `cars` + 4-policy RLS |
| 0003 | `require_car_model.sql` | Backfill + `NOT NULL` on `cars.model` |
| 0004 | `car_extra_fields.sql` | color, category, drivetrain (RWD/FWD/AWD/4WD), power_hp, weight_kg |
| 0005 | `sessions.sql` | `tracks`, `tire_compounds`, `sessions` + enums + RLS |
| 0006 | `laps_sectors.sql` | `laps` (integer ms) + `sectors` + RLS |
| 0007 | `telemetry.sql` | `telemetry_samples` (time-series) + indexes + RLS |
| 0008 | `realtime.sql` | Publishes `laps` + `sectors` to `supabase_realtime` |
| 0009 | `records_views.sql` | `v_track_bests` + `v_track_car_bests` (security_invoker views) |
| 0010 | `goals.sql` | `goals` table + RLS |

Then the **seeds** (one-time, optional, but the app is much more fun with data):

| File | What it does |
|---|---|
| `seeds/0002_tracks_compounds.sql` | 29 tracks + 5 F1 tire compounds |
| `seeds/0001_my_cars.sql` | A 30-car personal collection (edit the email at the top to your own) |
| `seeds/0003_synth_lap_data.sql` | Synthesizes 2 realistic sessions per car with 6–10 laps each, scaled by car perf and track length |

Then:

```bash
npm run dev          # http://localhost:3000
npm test             # 47 unit tests
npm run build        # production build
```

---

## Phases (build narrative)

The app was built phase-by-phase so each step taught one or two new things. The git log mirrors this — every phase is a single commit you can read top-to-bottom.

| # | Phase | What was learned |
|---|---|---|
| 1 | **Project + Auth + Layout** | Next.js scaffold, `@supabase/ssr` cookie pattern, middleware-based auth, server actions, shadcn's base-ui `render` prop, dark theme. |
| 2 | **Garage CRUD** | RLS policies (one per CRUD verb), server actions + `revalidatePath`, shared form components, alert-dialog confirmations. Defense-in-depth (DB constraint + Zod + Select dropdown for drivetrain). |
| 3 | **Sessions** | Reference tables vs user-owned tables (different RLS patterns), Supabase JS nested selects (`track:tracks (...)`), Postgres enums, custom render in `SelectValue` for friendly labels. |
| 4 | **Laps + Sectors + Stats + Charts** | Integer milliseconds for all time values, pure-function stats library, Recharts line + bar charts with reference lines, Vitest setup. |
| 5 | **Fake telemetry generator** | Pure-function synthesizer with corner model, 20 Hz sample rate, bulk-insert in 500-row chunks, dedicated charts page. |
| 6 | **CSV upload** | First **API route** in the project (vs server actions); PapaParse with header detection, range validation, row-numbered errors. |
| 7 | **Realtime** | Postgres publications, `useRealtimeLaps` custom hook, server-component-for-first-paint + client-component-for-live-updates split. |
| **+** | **Records** | `DISTINCT ON` greatest-n-per-group SQL idiom, `security_invoker` views (RLS-respecting), sortable client tables. |
| **+** | **Track insights** | Pearson correlation in TypeScript, profile classification from data with heuristic fallback, recommendation engine. |
| **+** | **Goals** | `upsert` with `onConflict`, per-(car, track) targets, progress badges with three states. |
| **+** | **Settings** | Profile updates synced across `profiles` table + `user_metadata`, password-reset email, sign out. |
| **+** | **Polish** | `loading.tsx` skeletons, `error.tsx` + `not-found.tsx`, per-route `metadata.title` + dynamic `generateMetadata`, light/dark/system theme switcher. |

---

## Design system

### Theme

- **Default: dark.** Telemetry apps look better dark — easier on the eyes when staring at sector deltas.
- **Light + system** modes available via the user dropdown (next-themes).
- Theme tokens live in `src/app/globals.css` as OKLCH values; `:root` for light, `.dark` for dark.

### Color palette

The whole app's accent system is just six functional colors. Tailwind 4 lets us reference them via CSS variables.

| Token / Hex | Used for |
|---|---|
| `#a78bfa` (violet-400) | **Primary accent** — personal bests, best-lap reference line, "Live" badge, recommended-car highlights, sector PBs |
| `#22c55e` (green-500) | Throttle channel, goal-hit confirmation, success toasts |
| `#ef4444` (red-500) | Brake channel, destructive actions, error states |
| `#60a5fa` (blue-400) | Speed trace, front-left tire temp, secondary chart series |
| `#f97316` (orange-500) | RPM line, front-right tire temp |
| `#facc15` (yellow-400) | Medium tire compound; chart variety |
| Background / muted | `oklch(0.145 …)` dark / `oklch(1 …)` light + cards one step lighter |

Tire compounds match the **Pirelli F1 spec**: Soft = red, Medium = yellow, Hard = white, Intermediate = green, Wet = blue. Color is stored in the `tire_compounds` table so the badge renders dynamically.

### Typography

- **Geist Sans** for UI text
- **Geist Mono** for all numbers (lap times, KPI values, speeds, sector times) — fixed-width prevents jitter when values change live

### UI patterns

- **Sidebar collapsible-to-icons** with active-state highlighting
- **Cards** for grouped content, **tables** for sortable data, **stat tiles** for KPIs
- **Confirmation alert-dialogs** for destructive actions (delete car/session/lap, clear telemetry)
- **Toast notifications** (sonner) for async feedback
- **Skeletons** for streamed loading states — page shell appears instantly
- **Empty states** with clear next-action buttons everywhere a collection can be empty

---

## Architecture decisions worth knowing

These came up while building and ended up shaping the codebase.

- **Times are integer milliseconds, everywhere.** Never floats, never strings. Parsed at the form boundary (`parseLapTime`), formatted at the display boundary (`formatLapTime`). Exact math + indexable.
- **RLS is the security model.** Server actions trust the DB. Every user-owned table has four policies (select/insert/update/delete own). Reference tables grant `select to authenticated`. Views use `with (security_invoker = true)` so they don't bypass RLS by running as the owner.
- **Server components for first paint, client islands for interactivity.** The session detail page server-renders the shell + initial laps, then hands off to `RealtimeSessionDashboard` for live state. This is the canonical App Router pattern.
- **Defense in depth.** Drivetrain is constrained at the DB (`CHECK ... IN (...)`), the Zod schema (`z.enum`), AND the UI (`Select` dropdown). Catches different failure modes at different layers.
- **Schemas validated twice = same input shape required.** Form → server passes pre-transformed data, so optional fields use `z.preprocess` to accept `string | null | undefined` as input. Caught with a real bug in Phase 2.
- **Lap comparison aligns on % of lap progress, not seconds.** Two laps of different durations need a shared X axis to be comparable; the `resampleByProgress` helper buckets each to 500 points.
- **Refetch-on-event for realtime.** Simpler than merging deltas, fine for human cadence. Worth complexifying only at high event rates.
- **Avoid the Supabase 1000-row response cap** with per-lap `head: true, count: 'exact'` lookups instead of `select('lap_id')` against millions of telemetry rows.

---

## Goals & vision

This started as "learn the stack." It turned into something more interesting once goals + insights were added:

> **Goal:** answer "what car should I take to which track to get faster?" for a motorsports fan, using only the data they've already entered.

The Records, Track Insights, and Goal features together turn the dashboard from "passive log" into "decision tool":

- **Records** answers "what have I done?"
- **Track Insights** answers "what should I try next?"
- **Goals** answers "am I getting closer?"

Realtime + CSV upload exist so that, in the future, a track-side device could stream live lap times in while you sit in the pits and watch the dashboard update.

---

## Project structure

```
src/
  app/
    layout.tsx                    # root: fonts, ThemeProvider, TooltipProvider, Toaster
    page.tsx                      # /  → redirects based on auth state
    error.tsx                     # global error boundary
    not-found.tsx                 # 404 page
    (auth)/
      layout.tsx                  # centered card shell
      actions.ts                  # loginAction / signupAction / logoutAction
      login/page.tsx
      signup/page.tsx
    (dashboard)/
      layout.tsx                  # protected: sidebar + sidebar-inset
      garage/
        page.tsx                  # grid of cars
        loading.tsx               # skeleton
        actions.ts
        new/page.tsx
        [carId]/{page,edit/page}.tsx
      sessions/
        page.tsx                  # list across all cars
        loading.tsx
        actions.ts                # session CRUD
        new/page.tsx              # ?carId pre-fills
        [sessionId]/
          page.tsx                # KPI + charts + lap table + quick-add
          loading.tsx
          edit/page.tsx
          actions.ts              # lap CRUD + telemetry generate
          goal-actions.ts
          telemetry/page.tsx      # 4 telemetry charts + lap selector + compare
      records/
        page.tsx                  # all-time bests per track
        [trackId]/page.tsx        # per-car bests + top 20 laps
      tracks/
        page.tsx                  # track insights index
        [trackId]/page.tsx        # profile + recommendations + correlations
      settings/
        page.tsx                  # profile, password, sign out
        actions.ts
    api/
      telemetry/upload/route.ts   # CSV ingest endpoint
  components/
    layout/                       # AppSidebar, NavUser, TopBar
    ui/                           # shadcn primitives
    garage/                       # CarCard, CarForm, CarDeleteButton
    sessions/                     # SessionCard, SessionForm, WeatherBadge, CompoundBadge
    laps/                         # LapTable, LapQuickAdd, RealtimeSessionDashboard
    charts/                       # speed / throttle-brake / rpm-gear / tire-temps / lap-progression / sector-compare
    telemetry/                    # CsvUploadButton, GenerateTelemetryButton, LapSelector, CompareLapSelector
    records/                      # TrackBestsTable
    stats/                        # KpiGrid
    goals/                        # GoalBadge, SetGoalDialog
    settings/                     # ProfileForm, PasswordResetButton
    theme-provider.tsx
    theme-toggle.tsx              # menu items in user dropdown
    skeletons.tsx                 # shared loading shells
  hooks/
    use-realtime-laps.ts          # Postgres-changes subscription
    use-mobile.ts                 # shadcn sidebar
  lib/
    supabase/                     # client.ts, server.ts, middleware.ts
    validation/                   # auth.ts, car.ts, session.ts, lap.ts, goal.ts, profile.ts
    stats/lap-stats.ts            # pure-function stats rollup
    telemetry/
      generator.ts                # synthesize 20 Hz traces from a lap row
      csv.ts                      # PapaParse + range validation
      compare.ts                  # resample two laps to lap-progress %
    insights/track-analysis.ts    # Pearson correlation + recommendations
    format.ts                     # parseLapTime / formatLapTime / formatGap
    utils.ts                      # cn (shadcn)
  types/domain.ts                 # hand-written app types
  middleware.ts
public/
  sample-telemetry.csv            # downloadable example for CSV upload feature
supabase/
  migrations/                     # 0001..0010 schema changes, run in order
  seeds/                          # one-time data inserts
tests/                            # vitest (47 tests)
  format.test.ts
  lap-stats.test.ts
  telemetry-generator.test.ts
  csv.test.ts
  track-analysis.test.ts
```

---

## Smoke checklists (per phase)

Walk these manually after running the corresponding migration to confirm everything is wired.

### Phase 1 — auth + shell
- [ ] Visiting `/` while logged out redirects to `/login`.
- [ ] Signing up lands on `/garage`; sidebar shows your display name.
- [ ] `select * from profiles;` shows your row.
- [ ] Log out / log back in works.

### Phase 2 — garage CRUD
- [ ] Adding a car with required + optional fields works.
- [ ] Form rejects out-of-range year, missing name/model.
- [ ] Edit + delete work.
- [ ] Incognito as a second user sees an empty garage (RLS proof).

### Phase 3 — sessions
- [ ] Create / edit / delete sessions; reference dropdowns populated; per-car list updates.

### Phase 4 — laps + stats + charts
- [ ] Quick-add accepts `1:23.456` and sector times like `28.123`.
- [ ] KPI strip updates live; best turns purple.
- [ ] Lap-progression chart appears at 2+ laps with dashed best-lap line.
- [ ] Sector chart highlights PBs in purple.
- [ ] Mark invalid greys the row, removes from best/avg.
- [ ] `npm test` passes (current count: 47).

### Phase 5 — fake telemetry
- [ ] Telemetry page → "Generate" → toast confirms inserted samples.
- [ ] Lap selector defaults to best lap; switching laps changes the URL.
- [ ] Throttle + brake never both nonzero.
- [ ] Tire temps drift up 70°C → ~95°C across the lap.

### Phase 6 — CSV upload
- [ ] Download `sample-telemetry.csv` via the "sample format" link.
- [ ] Upload to a lap with no telemetry → 21 samples toast.
- [ ] Re-upload same → 409 "delete first".
- [ ] Mangle the header → 400 with a clear error.
- [ ] Row with `throttle_pct=150` → row-numbered error.

### Phase 7 — realtime
- [ ] "Live" badge appears (green dot pulses).
- [ ] Open same session in two tabs → add lap in A → table/KPIs/charts update in B without reload.
- [ ] Delete lap in A → vanishes in B.
- [ ] Incognito as a different user → no cross-tenant events (RLS).

### Records
- [ ] Sidebar → Records shows stats + sortable table of all-time bests.
- [ ] Click a track → drill-in shows per-car bests with gap-to-overall + top-20 laps.

### Track insights
- [ ] Sidebar → Track insights lists tracks with profile labels.
- [ ] Drill-in shows profile, top-3 driven, three "try these next" cards from your garage, and correlation cards.
- [ ] Profile says "Based on track length" when data is sparse.

### Goals
- [ ] On a session page, click "Set goal" → enter target → save → badge appears.
- [ ] Set a target slower than your best → badge turns green "✓ Goal hit on Lap N".
- [ ] Edit goal updates the badge; Clear removes it.

### Settings
- [ ] Update display name → toast → sidebar reflects new name.
- [ ] "Send password reset email" delivers an email from Supabase.
- [ ] Theme toggle persists across reloads.

---

## Testing

```bash
npm test            # one-shot
npm run test:watch  # vitest in watch mode
```

47 tests covering:

- `format.ts` — lap-time parsing/formatting/gap formatting edge cases
- `stats/lap-stats.ts` — best/avg/delta/consistency/theoretical-best
- `telemetry/generator.ts` — sample count, throttle/brake exclusivity, fuel monotonicity
- `telemetry/csv.ts` — header validation, range checks, comma-decimal support, row numbering
- `insights/track-analysis.ts` — Pearson math, recommendations, profile signal detection

Pure functions wherever possible — the heavy logic (stats, generator, CSV parser, analysis) doesn't touch React or Supabase, so it's all testable in isolation.

---

## What's next

The seven planned phases shipped, plus four bonus features (Records, Track Insights, Goals, Settings + Polish). Plausible next steps:

- **Deploy to Vercel** — production URL, env vars in prod, build-on-push.
- **Generated DB types** — `npx supabase gen types typescript` for fully-typed queries.
- **Account delete** — needs a `security definer` Postgres function (`auth.users` is locked down).
- **Mobile lap timer** — a `/timer` route optimized for one-thumb use at the track, streaming straight into a session.
- **Conditions analysis** — average pace by weather / tire compound / time of day.
- **CI** — a GitHub Action running `npm test` + `npm run build` on every push.
