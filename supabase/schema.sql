-- Supabase Schema for HSC 2028 Only Discipline (Science Group)
-- Run this SQL in your Supabase SQL Editor when you connect a project.
-- Safe to re-run: tables use IF NOT EXISTS and policies are dropped first.
--
-- NOTE: `profiles` columns below match the live hsc-only-discipline
-- project (which pre-dated this app). The app upserts full_name /
-- group_name / institution on login (syncProfile) and reads aggregates
-- back through leaderboard_view — never raw rows of other users.

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  group_name text,
  institution text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now())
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

alter table public.daily_tasks enable row level security;
alter table public.syllabus_progress enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.commitment_logs enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "Users manage own tasks" on public.daily_tasks;
create policy "Users manage own tasks" on public.daily_tasks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own syllabus" on public.syllabus_progress;
create policy "Users manage own syllabus" on public.syllabus_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own focus sessions" on public.focus_sessions;
create policy "Users manage own focus sessions" on public.focus_sessions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own commitments" on public.commitment_logs;
create policy "Users manage own commitments" on public.commitment_logs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own profile" on public.profiles;
create policy "Users manage own profile" on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- Public leaderboard aggregates. security_invoker = false is intentional:
-- the view exposes only display name / college / totals (no emails, no
-- per-day history), while the base tables stay owner-only via RLS.
create or replace view public.leaderboard_view with (security_invoker = false) as
select
  p.id as user_id,
  coalesce(p.full_name, 'HSC শিক্ষার্থী') as full_name,
  coalesce(p.institution, '') as institution,
  coalesce(fs.total_minutes, 0)::int as total_minutes,
  coalesce(fs.session_days, 0)::int as session_days,
  coalesce(st.streak_days, 0)::int as streak_days,
  coalesce(t.tasks_total, 0)::int as tasks_total,
  coalesce(t.tasks_done, 0)::int as tasks_done
from public.profiles p
left join (
  select user_id,
         sum(minutes) as total_minutes,
         count(distinct (completed_at at time zone 'Asia/Dhaka')::date) as session_days
  from public.focus_sessions
  group by user_id
) fs on fs.user_id = p.id
left join (
  select user_id, count(*) as tasks_total,
         count(*) filter (where completed) as tasks_done
  from public.daily_tasks
  group by user_id
) t on t.user_id = p.id
left join lateral (
  with recursive days as (
    select distinct (completed_at at time zone 'Asia/Dhaka')::date as d
    from public.focus_sessions
    where user_id = p.id
  ),
  anchor as (
    select max(d) as md, (now() at time zone 'Asia/Dhaka')::date as today from days
  ),
  walk(d, cnt) as (
    select md, 1 from anchor where md = today or md = today - 1
    union all
    select w.d - 1, w.cnt + 1 from walk w join days on days.d = w.d - 1
  )
  select coalesce(max(cnt), 0) as streak_days from walk
) st on true;

grant select on public.leaderboard_view to anon, authenticated;
