-- Race Telemetry Garage - Records / leaderboard views
--
-- Two convenience views to power the /records pages. Both use the
-- "greatest-n-per-group" Postgres idiom via DISTINCT ON, which picks the
-- single best row per partition based on ORDER BY.
--
-- IMPORTANT: views default to running as their owner (superuser via
-- Supabase), which would bypass RLS. We need `security_invoker = true`
-- so the view executes with the *querying user's* privileges, which
-- means RLS policies on the underlying tables apply.

-- ---------------------------------------------------------------
-- v_track_bests: one row per (user, track) = your fastest valid
-- lap at that track, with the car + session that set it.
-- ---------------------------------------------------------------
create or replace view public.v_track_bests
with (security_invoker = true) as
select distinct on (s.user_id, s.track_id)
  s.user_id,
  s.track_id,
  t.name           as track_name,
  t.country        as track_country,
  t.length_m       as track_length_m,
  l.id             as lap_id,
  l.lap_time_ms    as best_lap_time_ms,
  l.top_speed_kmh,
  l.created_at,
  s.id             as session_id,
  s.started_at     as session_started_at,
  c.id             as car_id,
  c.name           as car_name,
  c.manufacturer   as car_manufacturer,
  c.model          as car_model
from public.laps     l
join public.sessions s on s.id = l.session_id
join public.cars     c on c.id = s.car_id
join public.tracks   t on t.id = s.track_id
where l.is_valid = true
order by s.user_id, s.track_id, l.lap_time_ms asc;

-- ---------------------------------------------------------------
-- v_track_car_bests: one row per (user, track, car) = your fastest
-- valid lap at that track with that specific car. Powers the
-- "per-car comparison" view on the track detail page.
-- ---------------------------------------------------------------
create or replace view public.v_track_car_bests
with (security_invoker = true) as
select distinct on (s.user_id, s.track_id, s.car_id)
  s.user_id,
  s.track_id,
  s.car_id,
  c.name           as car_name,
  c.manufacturer   as car_manufacturer,
  c.model          as car_model,
  c.color          as car_color,
  c.power_hp,
  c.weight_kg,
  l.id             as lap_id,
  l.lap_time_ms    as best_lap_time_ms,
  l.top_speed_kmh,
  l.created_at,
  s.id             as session_id,
  s.started_at     as session_started_at
from public.laps     l
join public.sessions s on s.id = l.session_id
join public.cars     c on c.id = s.car_id
where l.is_valid = true
order by s.user_id, s.track_id, s.car_id, l.lap_time_ms asc;
