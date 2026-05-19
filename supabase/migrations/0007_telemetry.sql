-- Race Telemetry Garage - Phase 5 migration
-- High-volume time-series. Expect ~1800 rows per 90s lap at 20 Hz.

create table if not exists public.telemetry_samples (
  id            bigserial primary key,
  lap_id        uuid not null references public.laps(id) on delete cascade,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  t_ms          integer not null check (t_ms >= 0),
  speed_kmh     numeric(5,1),
  throttle_pct  smallint check (throttle_pct is null or throttle_pct between 0 and 100),
  brake_pct     smallint check (brake_pct is null or brake_pct between 0 and 100),
  rpm           integer check (rpm is null or rpm >= 0),
  gear          smallint check (gear is null or gear between 0 and 8),
  tire_temp_fl  numeric(4,1),
  tire_temp_fr  numeric(4,1),
  tire_temp_rl  numeric(4,1),
  tire_temp_rr  numeric(4,1),
  fuel_l        numeric(5,2) check (fuel_l is null or fuel_l >= 0)
);

create index if not exists telemetry_lap_t_idx
  on public.telemetry_samples(lap_id, t_ms);
create index if not exists telemetry_user_idx
  on public.telemetry_samples(user_id);

alter table public.telemetry_samples enable row level security;

drop policy if exists "telemetry_select_own" on public.telemetry_samples;
create policy "telemetry_select_own" on public.telemetry_samples
  for select using (auth.uid() = user_id);

drop policy if exists "telemetry_insert_own" on public.telemetry_samples;
create policy "telemetry_insert_own" on public.telemetry_samples
  for insert with check (auth.uid() = user_id);

drop policy if exists "telemetry_delete_own" on public.telemetry_samples;
create policy "telemetry_delete_own" on public.telemetry_samples
  for delete using (auth.uid() = user_id);
