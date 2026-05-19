-- Synthesize sessions + laps + sectors for every car in your garage.
--
-- Idempotent per car: any car that already has at least one session is
-- skipped, so re-running this won't double up data. To wipe and re-seed:
--   delete from public.sessions
--   where user_id = (select id from auth.users where email = 'mhuguet@robotix.es');
-- (cascades through laps + sectors automatically)
--
-- Realism model:
--   avg_speed_kmh = least(240, 80 + (hp/kg * 1000) * 0.4)
--   lap_time_ms   = round(length_m / (avg_speed_kmh / 3.6) * 1000)
--   per-lap variance ±1.5%, slight learning curve (laps 1-2 ~1.5% slower)
--   sectors split lap into 3 roughly even thirds with ±2% variance

do $$
declare
  v_user_id            uuid;
  v_car                record;
  v_track              record;
  v_compound_id        uuid;
  v_session_id         uuid;
  v_session_type       session_type;
  v_weather            weather;
  v_avg_kmh            numeric;
  v_base_lap_ms        integer;
  v_lap_count          integer;
  v_lap_num            integer;
  v_lap_ms             integer;
  v_lap_id             uuid;
  v_sector_count       smallint;
  v_sec_split          numeric[];  -- relative weight per sector
  v_top_speed          numeric;
  i                    int;
  v_seconds_offset     integer;
begin
  select id into v_user_id from auth.users where email = 'mhuguet@robotix.es';
  if v_user_id is null then
    raise notice 'No auth user found for mhuguet@robotix.es — aborting.';
    return;
  end if;

  for v_car in
    select id, name, power_hp, weight_kg
    from public.cars
    where user_id = v_user_id
      and not exists (
        select 1 from public.sessions s where s.car_id = cars.id
      )
  loop
    -- skip cars with insufficient perf data (we need both numbers to scale)
    if v_car.power_hp is null or v_car.weight_kg is null then
      continue;
    end if;

    v_avg_kmh := least(
      240,
      80 + (v_car.power_hp::numeric / v_car.weight_kg * 1000) * 0.4
    );

    -- Two sessions per car at random tracks
    for v_track in
      select id, name, length_m, sector_count
      from public.tracks
      where length_m is not null
      order by random()
      limit 2
    loop
      v_session_type := (array['practice','qualifying','race','test'])
        [1 + floor(random() * 4)::int]::session_type;
      v_weather := (array['dry','dry','dry','damp','wet','mixed'])
        [1 + floor(random() * 6)::int]::weather; -- bias toward dry
      select id into v_compound_id
      from public.tire_compounds order by random() limit 1;

      v_base_lap_ms := round(
        v_track.length_m::numeric / (v_avg_kmh / 3.6) * 1000
      )::int;

      -- 6-10 laps per session
      v_lap_count := 6 + floor(random() * 5)::int;
      v_sector_count := coalesce(v_track.sector_count, 3);

      -- Backdate started_at by a few days, varying per session
      v_seconds_offset := -1 * floor(random() * 30 * 86400)::int;

      insert into public.sessions
        (user_id, car_id, track_id, tire_compound_id, session_type,
         weather, track_temp_c, air_temp_c, started_at, notes)
      values
        (v_user_id, v_car.id, v_track.id, v_compound_id, v_session_type,
         v_weather,
         (18 + floor(random() * 20))::smallint,   -- track temp
         (15 + floor(random() * 15))::smallint,   -- air temp
         now() + (v_seconds_offset * interval '1 second'),
         null)
      returning id into v_session_id;

      -- Approximate top speed for the chart (scales with avg_kmh)
      v_top_speed := round((v_avg_kmh * 1.5)::numeric, 1);

      for v_lap_num in 1..v_lap_count loop
        -- Learning curve: first 2 laps ~1.5% slow
        if v_lap_num <= 2 then
          v_lap_ms := round(v_base_lap_ms * (1.015 + (random() * 0.01)));
        else
          v_lap_ms := round(v_base_lap_ms * (0.99 + (random() * 0.025)));
        end if;

        insert into public.laps
          (session_id, user_id, lap_number, lap_time_ms, top_speed_kmh, is_valid)
        values
          (v_session_id, v_user_id, v_lap_num, v_lap_ms,
           round((v_top_speed * (0.97 + random() * 0.06))::numeric, 1),
           true)
        returning id into v_lap_id;

        -- Build sector splits: roughly even, with ±2% noise.
        v_sec_split := array[]::numeric[];
        for i in 1..v_sector_count loop
          v_sec_split := array_append(v_sec_split, 0.98 + random() * 0.04);
        end loop;
        -- Normalize so weights sum to 1
        declare
          total numeric := 0;
        begin
          for i in 1..array_length(v_sec_split, 1) loop
            total := total + v_sec_split[i];
          end loop;
          for i in 1..array_length(v_sec_split, 1) loop
            v_sec_split[i] := v_sec_split[i] / total;
          end loop;
        end;

        for i in 1..v_sector_count loop
          insert into public.sectors (lap_id, sector_number, sector_time_ms)
          values (v_lap_id, i, round(v_lap_ms * v_sec_split[i])::int);
        end loop;
      end loop;
    end loop;
  end loop;
end $$;

-- Quick sanity counts after the run.
select
  (select count(*) from public.sessions
    where user_id = (select id from auth.users where email = 'mhuguet@robotix.es')) as sessions,
  (select count(*) from public.laps
    where user_id = (select id from auth.users where email = 'mhuguet@robotix.es')) as laps,
  (select count(*) from public.sectors s
    join public.laps l on l.id = s.lap_id
    where l.user_id = (select id from auth.users where email = 'mhuguet@robotix.es')) as sectors;
