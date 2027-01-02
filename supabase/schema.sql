-- Supabase Schema for HSC 2028 Only Discipline (Science Group)
-- Run this SQL in your Supabase SQL Editor when you connect a project.
-- This script is IDEMPOTENT: it is safe to run multiple times.

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  college_name text,
  target_gpa numeric(3,2) default 5.00,
  daily_goal_hours numeric(4,1) default 6.0,
  streak_days integer default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

create table if not exists public.daily_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  subject text not null,
  duration_min integer default 45,
  completed boolean default false,
  missed boolean default false,
  task_date date default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Migration for databases created with an older version of this file
alter table public.daily_tasks add column if not exists missed boolean default false;

create table if not exists public.syllabus_progress (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  chapter_id text not null,
  status text check (status in ('not_started', 'in_progress', 'completed', 'revision')) default 'not_started',
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  unique (user_id, chapter_id)
);

create table if not exists public.focus_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  subject text not null,
  minutes integer not null,
  mode text default 'pomodoro',
  completed_at timestamp with time zone default timezone('utc'::text, now())
);

create table if not exists public.commitment_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  log_date date default current_date,
  pledge_signed boolean default true,
  rules_followed jsonb default '[]'::jsonb,
  reflection text,
  unique (user_id, log_date)
);

-- Per-account key/value store — anything that is not a table-shaped record
-- lives here: streak, custom MCQs, custom CQs, exam name, exam history.
create table if not exists public.user_kv (
  user_id uuid references auth.users on delete cascade not null,
  key text not null,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  primary key (user_id, key)
);

-- Multi-user leaderboard — every signed-in student can read all rows; each
-- student can only write their own row. The client pushes its own metrics.
create table if not exists public.leaderboard_entries (
  user_id uuid references auth.users on delete cascade primary key,
  display_name text not null default 'HSC 2028 শিক্ষার্থী',
  discipline_score integer default 0,
  streak_days integer default 0,
  focus_minutes integer default 0,
  chapters_completed integer default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

alter table public.profiles enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.syllabus_progress enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.commitment_logs enable row level security;
alter table public.user_kv enable row level security;
alter table public.leaderboard_entries enable row level security;

-- RLS policies are created only when missing, so re-running never errors.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users manage own profile'
  ) then
    create policy "Users manage own profile" on public.profiles
      for all using (auth.uid() = id) with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'daily_tasks' and policyname = 'Users manage own tasks'
  ) then
    create policy "Users manage own tasks" on public.daily_tasks
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'syllabus_progress' and policyname = 'Users manage own syllabus'
  ) then
    create policy "Users manage own syllabus" on public.syllabus_progress
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'focus_sessions' and policyname = 'Users manage own focus sessions'
  ) then
    create policy "Users manage own focus sessions" on public.focus_sessions
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'commitment_logs' and policyname = 'Users manage own commitments'
  ) then
    create policy "Users manage own commitments" on public.commitment_logs
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'user_kv' and policyname = 'Users manage own kv'
  ) then
    create policy "Users manage own kv" on public.user_kv
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'leaderboard_entries' and policyname = 'Signed-in users read the leaderboard'
  ) then
    create policy "Signed-in users read the leaderboard" on public.leaderboard_entries
      for select using (auth.role() = 'authenticated');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'leaderboard_entries' and policyname = 'Users manage own leaderboard entry'
  ) then
    create policy "Users manage own leaderboard entry" on public.leaderboard_entries
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;
