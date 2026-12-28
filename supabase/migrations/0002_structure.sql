-- ============================================================
-- HSC Only Discipline — structural extension (Science / HSC 2028)
-- Aligns the schema with the NCTB HSC 2028 science-group structure:
-- compulsory (Bangla, English, ICT) + group (Physics, Chemistry,
-- Higher Mathematics, Biology), each science subject in 2 papers.
-- ============================================================

-- Subjects: board code, kind and paper count
alter table public.subjects add column if not exists subject_code text not null default '';
alter table public.subjects add column if not exists subject_kind text not null default 'group'
  check (subject_kind in ('compulsory', 'group', 'optional'));
alter table public.subjects add column if not exists paper_count int not null default 2;

-- Chapters belong to a paper (1st / 2nd)
alter table public.chapters add column if not exists paper int not null default 1
  check (paper in (1, 2));

-- Questions belong to a paper
alter table public.questions add column if not exists paper int not null default 1
  check (paper in (1, 2));

-- Exams belong to a paper
alter table public.exams add column if not exists paper int not null default 1
  check (paper in (1, 2));
alter table public.exams add column if not exists group_name text not null default 'science';
alter table public.exams add column if not exists template_id uuid;

-- ---------- Exam templates (one-click exam generation) ----------
create table if not exists public.exam_templates (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  paper int not null default 1,
  title_bn text not null default '',
  title_en text not null default '',
  mcq_count int not null default 25,
  cq_count int not null default 5,
  duration_minutes int not null default 60,
  sort_order int not null default 0
);

-- ---------- Learning resources (notes / slides / links) ----------
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  kind text not null default 'note' check (kind in ('note', 'slide', 'pdf', 'video', 'link')),
  title_bn text not null default '',
  title_en text not null default '',
  url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.exam_templates enable row level security;
alter table public.resources enable row level security;

drop policy if exists "exam_templates_select" on public.exam_templates;
create policy "exam_templates_select" on public.exam_templates for select to authenticated using (true);
drop policy if exists "exam_templates_insert" on public.exam_templates;
create policy "exam_templates_insert" on public.exam_templates for insert to authenticated with check (true);

drop policy if exists "resources_select" on public.resources;
create policy "resources_select" on public.resources for select to authenticated using (true);
drop policy if exists "resources_insert" on public.resources;
create policy "resources_insert" on public.resources for insert to authenticated with check (true);
