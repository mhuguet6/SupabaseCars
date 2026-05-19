-- Race Telemetry Garage - Phase 2 migration
-- Creates the cars table (user-owned) with RLS scoped to the owner.

create table if not exists public.cars (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  name         text not null,
  manufacturer text,
  model        text,
  year         smallint check (year is null or year between 1900 and 2100),
  notes        text,
  created_at   timestamptz not null default now()
);

create index if not exists cars_user_id_idx on public.cars(user_id);

alter table public.cars enable row level security;

drop policy if exists "cars_select_own" on public.cars;
create policy "cars_select_own" on public.cars
  for select using (auth.uid() = user_id);

drop policy if exists "cars_insert_own" on public.cars;
create policy "cars_insert_own" on public.cars
  for insert with check (auth.uid() = user_id);

drop policy if exists "cars_update_own" on public.cars;
create policy "cars_update_own" on public.cars
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cars_delete_own" on public.cars;
create policy "cars_delete_own" on public.cars
  for delete using (auth.uid() = user_id);
