-- Race Telemetry Garage - Phase 3 migration
-- Tracks + tire compounds as shared reference data; sessions as user-owned.

-- Enums --------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'session_type') then
    create type session_type as enum ('practice', 'qualifying', 'race', 'test');
  end if;
  if not exists (select 1 from pg_type where typname = 'weather') then
    create type weather as enum ('dry', 'damp', 'wet', 'mixed');
  end if;
end $$;

-- Tracks (reference) -------------------------------------------------
create table if not exists public.tracks (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  country      text,
  length_m     integer check (length_m is null or length_m > 0),
  sector_count smallint not null default 3 check (sector_count between 1 and 5)
);

alter table public.tracks enable row level security;

drop policy if exists "tracks_select_all_authenticated" on public.tracks;
create policy "tracks_select_all_authenticated" on public.tracks
  for select to authenticated using (true);

-- Tire compounds (reference) -----------------------------------------
create table if not exists public.tire_compounds (
  id       uuid primary key default gen_random_uuid(),
  name     text not null unique,
  color    text -- hex like '#FF3333' for the UI badge
);

alter table public.tire_compounds enable row level security;

drop policy if exists "compounds_select_all_authenticated" on public.tire_compounds;
create policy "compounds_select_all_authenticated" on public.tire_compounds
  for select to authenticated using (true);

-- Sessions (user-owned) ----------------------------------------------
create table if not exists public.sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  car_id           uuid not null references public.cars(id) on delete cascade,
  track_id         uuid not null references public.tracks(id),
  tire_compound_id uuid references public.tire_compounds(id),
  session_type     session_type not null default 'practice',
  weather          weather not null default 'dry',
  track_temp_c     smallint check (track_temp_c is null or track_temp_c between -20 and 80),
  air_temp_c       smallint check (air_temp_c is null or air_temp_c between -20 and 60),
  started_at       timestamptz not null default now(),
  notes            text,
  created_at       timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on public.sessions(user_id);
create index if not exists sessions_car_id_idx  on public.sessions(car_id);

alter table public.sessions enable row level security;

drop policy if exists "sessions_select_own" on public.sessions;
create policy "sessions_select_own" on public.sessions
  for select using (auth.uid() = user_id);

drop policy if exists "sessions_insert_own" on public.sessions;
create policy "sessions_insert_own" on public.sessions
  for insert with check (auth.uid() = user_id);

drop policy if exists "sessions_update_own" on public.sessions;
create policy "sessions_update_own" on public.sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own" on public.sessions
  for delete using (auth.uid() = user_id);
