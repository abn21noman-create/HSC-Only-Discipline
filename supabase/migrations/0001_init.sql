-- ============================================================
-- HSC Only Discipline — initial schema
-- ============================================================

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  group_name text not null default 'science',
  institution text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);

-- ---------- Subjects ----------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name_bn text not null,
  name_en text not null,
  group_name text not null default 'science',
  icon text not null default '📘',
  color text not null default '#338fff',
  sort_order int not null default 0
);

-- ---------- Chapters ----------
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name_bn text not null,
  name_en text not null,
  sort_order int not null default 0
);

-- ---------- Questions (MCQ + CQ) ----------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  kind text not null check (kind in ('mcq', 'cq')),
  question_bn text not null,
  question_en text not null,
  options jsonb,
  correct_key text,
  answer_bn text,
  answer_en text,
  explanation_bn text,
  explanation_en text,
  marks int not null default 1,
  difficulty text not null default 'medium',
  created_at timestamptz not null default now()
);
create index if not exists questions_subject_kind_idx on public.questions (subject_id, kind);
create index if not exists questions_chapter_idx on public.questions (chapter_id);

-- ---------- Daily study tasks ----------
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  title_bn text not null default '',
  title_en text not null default '',
  plan_date date not null,
  minutes int not null default 60,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists study_tasks_user_date_idx on public.study_tasks (user_id, plan_date);

-- ---------- Exams ----------
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title_bn text not null default '',
  title_en text not null default '',
  subject_id uuid references public.subjects(id) on delete set null,
  kind text not null default 'practice' check (kind in ('practice', 'live')),
  duration_minutes int not null default 30,
  total_marks int not null default 0,
  starts_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_questions (
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  position int not null default 0,
  primary key (exam_id, question_id)
);

-- ---------- Attempts ----------
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int not null default 0,
  total int not null default 0,
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted'))
);
create index if not exists attempts_user_idx on public.attempts (user_id);
create index if not exists attempts_exam_idx on public.attempts (exam_id);

-- ---------- Live exam rooms ----------
create table if not exists public.live_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  exam_id uuid references public.exams(id) on delete cascade,
  host_id uuid references public.profiles(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'running', 'finished')),
  starts_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.live_participants (
  room_id uuid not null references public.live_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int not null default 0,
  total int not null default 0,
  primary key (room_id, user_id)
);

-- ---------- Auto-create profile on signup ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, group_name, institution)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'group_name', 'science'),
    coalesce(new.raw_user_meta_data ->> 'institution', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.study_tasks enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.attempts enable row level security;
alter table public.live_rooms enable row level security;
alter table public.live_participants enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- catalog (read-only for signed-in students)
drop policy if exists "subjects_select" on public.subjects;
create policy "subjects_select" on public.subjects for select to authenticated using (true);
drop policy if exists "chapters_select" on public.chapters;
create policy "chapters_select" on public.chapters for select to authenticated using (true);
drop policy if exists "questions_select" on public.questions;
create policy "questions_select" on public.questions for select to authenticated using (true);

-- study tasks (own rows only)
drop policy if exists "study_tasks_all" on public.study_tasks;
create policy "study_tasks_all" on public.study_tasks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- exams
drop policy if exists "exams_select" on public.exams;
create policy "exams_select" on public.exams for select to authenticated using (true);
drop policy if exists "exams_insert" on public.exams;
create policy "exams_insert" on public.exams for insert to authenticated with check (true);
drop policy if exists "exams_update" on public.exams;
create policy "exams_update" on public.exams for update to authenticated using (true) with check (true);

-- exam questions
drop policy if exists "exam_questions_select" on public.exam_questions;
create policy "exam_questions_select" on public.exam_questions for select to authenticated using (true);
drop policy if exists "exam_questions_insert" on public.exam_questions;
create policy "exam_questions_insert" on public.exam_questions for insert to authenticated with check (true);

-- attempts: read all (leaderboard), write own
drop policy if exists "attempts_select" on public.attempts;
create policy "attempts_select" on public.attempts for select to authenticated using (true);
drop policy if exists "attempts_insert" on public.attempts;
create policy "attempts_insert" on public.attempts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "attempts_update" on public.attempts;
create policy "attempts_update" on public.attempts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- live rooms
drop policy if exists "live_rooms_select" on public.live_rooms;
create policy "live_rooms_select" on public.live_rooms for select to authenticated using (true);
drop policy if exists "live_rooms_insert" on public.live_rooms;
create policy "live_rooms_insert" on public.live_rooms for insert to authenticated with check (true);
drop policy if exists "live_rooms_update" on public.live_rooms;
create policy "live_rooms_update" on public.live_rooms for update to authenticated using (true) with check (true);

-- live participants
drop policy if exists "live_participants_select" on public.live_participants;
create policy "live_participants_select" on public.live_participants for select to authenticated using (true);
drop policy if exists "live_participants_insert" on public.live_participants;
create policy "live_participants_insert" on public.live_participants for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "live_participants_update" on public.live_participants;
create policy "live_participants_update" on public.live_participants for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Realtime ----------
alter publication supabase_realtime add table public.live_rooms;
alter publication supabase_realtime add table public.live_participants;
alter publication supabase_realtime add table public.attempts;
