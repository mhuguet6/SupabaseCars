-- Race Telemetry Garage - Phase 7 migration
-- Enable Supabase Realtime on the lap-related tables so the session
-- dashboard can stream INSERT / UPDATE / DELETE events to subscribers.
--
-- Realtime works by adding tables to a built-in publication named
-- `supabase_realtime`. RLS still applies — clients only receive changes
-- they're authorised to read.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'laps'
  ) then
    alter publication supabase_realtime add table public.laps;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sectors'
  ) then
    alter publication supabase_realtime add table public.sectors;
  end if;
end $$;
