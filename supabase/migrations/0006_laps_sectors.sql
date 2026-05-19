-- Race Telemetry Garage - Phase 4 migration
-- Laps and sectors. Times are stored as INTEGER MILLISECONDS — never
-- floats, never strings. Integer math is exact and indexes are fast.

create table if not exists public.laps (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references public.sessions(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade, -- denormalized for fast RLS
  lap_number     integer not null check (lap_number > 0),
  lap_time_ms    integer not null check (lap_time_ms > 0),
  top_speed_kmh  numeric(5,1) check (top_speed_kmh is null or top_speed_kmh > 0),
  is_valid       boolean not null default true,
  created_at     timestamptz not null default now(),
  unique (session_id, lap_number)
);

create index if not exists laps_session_lap_idx
  on public.laps(session_id, lap_number);
create index if not exists laps_user_id_idx on public.laps(user_id);

alter table public.laps enable row level security;

drop policy if exists "laps_select_own" on public.laps;
create policy "laps_select_own" on public.laps
  for select using (auth.uid() = user_id);

drop policy if exists "laps_insert_own" on public.laps;
create policy "laps_insert_own" on public.laps
  for insert with check (auth.uid() = user_id);

drop policy if exists "laps_update_own" on public.laps;
create policy "laps_update_own" on public.laps
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "laps_delete_own" on public.laps;
create policy "laps_delete_own" on public.laps
  for delete using (auth.uid() = user_id);


create table if not exists public.sectors (
  id              uuid primary key default gen_random_uuid(),
  lap_id          uuid not null references public.laps(id) on delete cascade,
  sector_number   smallint not null check (sector_number between 1 and 5),
  sector_time_ms  integer not null check (sector_time_ms > 0),
  unique (lap_id, sector_number)
);

create index if not exists sectors_lap_idx on public.sectors(lap_id);

alter table public.sectors enable row level security;

-- Sectors check ownership indirectly through the parent lap. Slightly
-- slower than a direct user_id check, but avoids duplicating the column.
drop policy if exists "sectors_select_via_lap" on public.sectors;
create policy "sectors_select_via_lap" on public.sectors
  for select using (
    exists (select 1 from public.laps l
            where l.id = sectors.lap_id and l.user_id = auth.uid())
  );

drop policy if exists "sectors_insert_via_lap" on public.sectors;
create policy "sectors_insert_via_lap" on public.sectors
  for insert with check (
    exists (select 1 from public.laps l
            where l.id = sectors.lap_id and l.user_id = auth.uid())
  );

drop policy if exists "sectors_update_via_lap" on public.sectors;
create policy "sectors_update_via_lap" on public.sectors
  for update using (
    exists (select 1 from public.laps l
            where l.id = sectors.lap_id and l.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.laps l
            where l.id = sectors.lap_id and l.user_id = auth.uid())
  );

drop policy if exists "sectors_delete_via_lap" on public.sectors;
create policy "sectors_delete_via_lap" on public.sectors
  for delete using (
    exists (select 1 from public.laps l
            where l.id = sectors.lap_id and l.user_id = auth.uid())
  );
