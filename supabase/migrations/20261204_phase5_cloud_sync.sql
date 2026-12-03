-- The Chess Atlas — Phase 5 Optional Cloud Synchronisation Schema & RLS Policies
-- Execute this migration in your Supabase SQL Editor when enabling optional multi-device sync.
-- Local-first execution works without configuring Supabase.

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Academy Scholar',
  experience_level text not null default 'Intermediate',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings_json jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Imported Games
create table if not exists public.games (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source_format text not null,
  original_pgn text not null,
  game_payload jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists idx_games_user_updated on public.games(user_id, updated_at desc);

-- 4. Game Analyses (Derived Stockfish Evaluations & Draft Puzzles)
create table if not exists public.game_analyses (
  game_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  engine_version text not null,
  analysis_payload jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id),
  foreign key (user_id, game_id) references public.games(user_id, id) on delete cascade
);
create index if not exists idx_analyses_user_updated on public.game_analyses(user_id, updated_at desc);

-- 5. Opening Repertoires
create table if not exists public.repertoires (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  color text not null check (color in ('w', 'b')),
  repertoire_payload jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists idx_repertoires_user_updated on public.repertoires(user_id, updated_at desc);

-- 6. Repertoire Lines (Indexed normalized table for queryability & spaced repetition)
create table if not exists public.repertoire_lines (
  id text not null,
  repertoire_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  line_payload jsonb not null,
  next_review_at timestamptz,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, repertoire_id) references public.repertoires(user_id, id) on delete cascade
);

-- 7. Learning Progress (Endgames, Tactics, Openings, Strategy, Checkmates, GM Archives, Skill Snapshot)
create table if not exists public.learning_progress (
  domain_key text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  progress_payload jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, domain_key)
);

-- 8. Achievements
create table if not exists public.achievements (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);

-- ─── Row-Level Security (RLS) ────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.games enable row level security;
alter table public.game_analyses enable row level security;
alter table public.repertoires enable row level security;
alter table public.repertoire_lines enable row level security;
alter table public.learning_progress enable row level security;
alter table public.achievements enable row level security;

-- Ownership Policies: only authenticated user owning the row can read or mutate
create policy "profiles_owner_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "user_settings_owner_all" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "games_owner_all" on public.games
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "game_analyses_owner_all" on public.game_analyses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "repertoires_owner_all" on public.repertoires
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "repertoire_lines_owner_all" on public.repertoire_lines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "learning_progress_owner_all" on public.learning_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "achievements_owner_all" on public.achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
