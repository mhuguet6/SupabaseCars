-- Race Telemetry Garage - Phase 2 follow-up
-- Make cars.model required.
--
-- Two steps because Postgres won't add a NOT NULL constraint to a column
-- that already contains NULL rows: first backfill, then add the constraint.

update public.cars
set model = 'Unknown'
where model is null;

alter table public.cars
  alter column model set not null;
