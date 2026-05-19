-- Race Telemetry Garage - Phase 2 extension
-- Adds richer spec fields to cars so we can capture data that matters
-- for telemetry analysis (drivetrain affects launch + cornering, power
-- and weight let us compute power-to-weight).

alter table public.cars
  add column if not exists color      text,
  add column if not exists category   text,
  add column if not exists drivetrain text,
  add column if not exists power_hp   integer,
  add column if not exists weight_kg  integer;

-- Constrain drivetrain to a known set so the UI Select stays honest.
alter table public.cars
  drop constraint if exists cars_drivetrain_check;
alter table public.cars
  add constraint cars_drivetrain_check
  check (drivetrain is null or drivetrain in ('RWD', 'FWD', 'AWD', '4WD'));

-- Power and weight must be positive when present.
alter table public.cars
  drop constraint if exists cars_power_hp_check;
alter table public.cars
  add constraint cars_power_hp_check
  check (power_hp is null or power_hp > 0);

alter table public.cars
  drop constraint if exists cars_weight_kg_check;
alter table public.cars
  add constraint cars_weight_kg_check
  check (weight_kg is null or weight_kg > 0);
