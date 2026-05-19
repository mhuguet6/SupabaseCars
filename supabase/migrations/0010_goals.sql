-- Race Telemetry Garage - Goals
-- One target lap time per (user, car, track). Lets the dashboard surface
-- progress against a target and a "✓ goal hit" badge once you beat it.

create table if not exists public.goals (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles(id) on delete cascade,
  car_id              uuid not null references public.cars(id) on delete cascade,
  track_id            uuid not null references public.tracks(id) on delete cascade,
  target_lap_time_ms  integer not null check (target_lap_time_ms > 0),
  created_at          timestamptz not null default now(),
  unique (user_id, car_id, track_id)
);

create index if not exists goals_user_id_idx on public.goals(user_id);
create index if not exists goals_car_track_idx on public.goals(car_id, track_id);

alter table public.goals enable row level security;

drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals
  for select using (auth.uid() = user_id);

drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals
  for insert with check (auth.uid() = user_id);

drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals
  for delete using (auth.uid() = user_id);
