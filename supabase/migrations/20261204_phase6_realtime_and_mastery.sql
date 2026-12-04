-- The Chess Atlas — Phase 6 Real-Time Publication & Schema Alignment Migration
-- Execute after 20261204_phase5_cloud_sync.sql when deploying hosted Supabase.

-- Align repertoires.color check constraint to accept both 'white'/'black' and legacy 'w'/'b'
alter table if exists public.repertoires drop constraint if exists repertoires_color_check;
alter table if exists public.repertoires
  add constraint repertoires_color_check check (color in ('w', 'b', 'white', 'black'));

-- Enable Supabase Realtime replication safely (idempotent) for all user-scoped tables
do $$
declare
  tbl text;
  tables text[] := array[
    'games',
    'game_analyses',
    'repertoires',
    'repertoire_lines',
    'learning_progress',
    'user_settings',
    'achievements'
  ];
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array tables loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $$;

-- Ensure REPLICA IDENTITY FULL so UPDATE & DELETE realtime payloads carry previous keys cleanly
alter table if exists public.games replica identity full;
alter table if exists public.game_analyses replica identity full;
alter table if exists public.repertoires replica identity full;
alter table if exists public.repertoire_lines replica identity full;
alter table if exists public.learning_progress replica identity full;
alter table if exists public.user_settings replica identity full;
alter table if exists public.achievements replica identity full;
