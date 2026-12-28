-- Supabase Schema for HSC 2028 Only Discipline (Science Group)
-- Run this SQL in your Supabase SQL Editor when you connect a project.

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
  task_date date default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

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

alter table public.profiles enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.syllabus_progress enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.commitment_logs enable row level security;

create policy "Users manage own profile" on public.profiles for all using (auth.uid() = id);
create policy "Users manage own tasks" on public.daily_tasks for all using (auth.uid() = user_id);
create policy "Users manage own syllabus" on public.syllabus_progress for all using (auth.uid() = user_id);
create policy "Users manage own focus sessions" on public.focus_sessions for all using (auth.uid() = user_id);
create policy "Users manage own commitments" on public.commitment_logs for all using (auth.uid() = user_id);
