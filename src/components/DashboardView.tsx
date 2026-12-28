"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { dict, type Lang } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Subject, StudyTask } from "@/lib/supabase/types";

const FALLBACK_SUBJECTS: Subject[] = [
  { id: "11111111-1111-4111-8111-000000000004", name_bn: "পদার্থবিজ্ঞান", name_en: "Physics", subject_code: "136", subject_kind: "group", paper_count: 2, chapter_count: 16 },
  { id: "11111111-1111-4111-8111-000000000005", name_bn: "রসায়ন", name_en: "Chemistry", subject_code: "137", subject_kind: "group", paper_count: 2, chapter_count: 10 },
  { id: "11111111-1111-4111-8111-000000000006", name_bn: "উচ্চতর গণিত", name_en: "Higher Mathematics", subject_code: "126", subject_kind: "group", paper_count: 2, chapter_count: 17 },
  { id: "11111111-1111-4111-8111-000000000007", name_bn: "জীববিজ্ঞান", name_en: "Biology", subject_code: "138", subject_kind: "group", paper_count: 2, chapter_count: 14 },
  { id: "11111111-1111-4111-8111-000000000003", name_bn: "তথ্য ও যোগাযোগ প্রযুক্তি", name_en: "ICT", subject_code: "127", subject_kind: "compulsory", paper_count: 1, chapter_count: 6 },
  { id: "11111111-1111-4111-8111-000000000001", name_bn: "বাংলা", name_en: "Bangla", subject_code: "101", subject_kind: "compulsory", paper_count: 2, chapter_count: 5 },
  { id: "11111111-1111-4111-8111-000000000002", name_bn: "ইংরেজি", name_en: "English", subject_code: "107", subject_kind: "compulsory", paper_count: 2, chapter_count: 4 },
];

const SUBJECT_ACCENTS: Record<string, string> = {
  "136": "from-blue-500 to-indigo-600",
  "137": "from-emerald-500 to-teal-600",
  "126": "from-violet-500 to-purple-600",
  "138": "from-green-500 to-emerald-600",
  "127": "from-sky-500 to-cyan-600",
  "101": "from-rose-500 to-pink-600",
  "107": "from-amber-500 to-orange-600",
};

const INITIAL_TASKS: StudyTask[] = [
  { id: "t1", title: "Physics 1st Paper — Vector & Motion review", subject: "136", done: false },
  { id: "t2", title: "Chemistry 1st Paper — Periodic Properties notes", subject: "137", done: false },
  { id: "t3", title: "Higher Math 1st Paper — Matrices practice", subject: "126", done: false },
];

export function DashboardView() {
  const [lang, setLang] = useState<Lang>("bn");
  const [subjects, setSubjects] = useState<Subject[]>(FALLBACK_SUBJECTS);
  const [tasks, setTasks] = useState<StudyTask[]>(INITIAL_TASKS);
  const [newTask, setNewTask] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const t = dict[lang];

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let cancelled = false;
    (async () => {
      const { data: subjRows } = await supabase
        .from("subjects")
        .select("id, name_bn, name_en, subject_code, subject_kind, paper_count")
        .order("subject_kind", { ascending: false });

      if (cancelled || !subjRows || subjRows.length === 0) return;

      const { data: chapRows } = await supabase
        .from("chapters")
        .select("subject_id");

      const counts = new Map<string, number>();
      (chapRows ?? []).forEach((c: { subject_id: string }) => {
        counts.set(c.subject_id, (counts.get(c.subject_id) ?? 0) + 1);
      });

      const merged: Subject[] = subjRows.map((s) => ({
        ...s,
        chapter_count: counts.get(s.id) ?? 0,
      }));
      if (!cancelled) setSubjects(merged);
    })().catch(() => {
      // Keep fallback subjects silently if unauthenticated or offline.
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const doneCount = tasks.filter((item) => item.done).length;
  const totalTasks = tasks.length;
  const progressPct = totalTasks === 0 ? 0 : Math.round((doneCount / totalTasks) * 100);

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      { id: `t-${Date.now()}`, title: trimmed, subject: "136", done: false },
      ...prev,
    ]);
    setNewTask("");
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCode.trim().toUpperCase();
    if (!code) return;
    setRoomNotice(
      lang === "bn"
        ? `রুম "${code}" প্রস্তুত হচ্ছে — পরবর্তী ধাপে লাইভ এক্সাম রুম চালু হবে।`
        : `Room "${code}" noted — the live exam room view will be wired in the next step.`
    );
  };

  return (
    <AppShell lang={lang} onToggleLang={() => setLang(lang === "bn" ? "en" : "bn")}>
      <div className="space-y-6">
        {/* Hero Banner */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2557] via-brand-700 to-indigo-600 text-white p-6 sm:p-8 lg:p-10 shadow-pop">
          <div className="absolute inset-0 bg-grid-subtle opacity-25 pointer-events-none" />
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-400/25 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 px-3 py-1 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {t.topbar.batch}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {t.hero.greeting}
              </h1>
              <p className="text-sm sm:text-base text-brand-100 leading-relaxed">
                {t.hero.subtitle}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#today-plan"
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-800 px-4 py-2.5 text-sm font-semibold shadow-sm hover:bg-brand-50 transition-colors"
                >
                  {t.hero.ctaPlan}
                </a>
                <a
                  href="#live-room"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 text-white px-4 py-2.5 text-sm font-semibold hover:bg-white/25 transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  {t.hero.ctaLive}
                </a>
              </div>
            </div>

            <div className="shrink-0 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-6 py-4 text-center md:text-right">
              <p className="text-xs uppercase tracking-wider text-brand-100 font-medium">
                {t.hero.daysLeftLabel}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold mt-0.5">
                {t.hero.daysLeftValue}
              </p>
              <p className="text-xs text-brand-100 mt-1">{t.hero.daysLeftSub}</p>
            </div>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-ink-100 p-5 shadow-card">
            <p className="text-xs font-medium text-ink-500">{t.stats.streak}</p>
            <p className="text-2xl font-bold text-ink-950 mt-1">{t.stats.streakVal}</p>
            <p className="text-xs text-emerald-600 font-medium mt-1">{t.stats.streakSub}</p>
          </div>
          <div className="rounded-2xl bg-white border border-ink-100 p-5 shadow-card">
            <p className="text-xs font-medium text-ink-500">{t.stats.tasks}</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-2xl font-bold text-ink-950">
                {doneCount}/{totalTasks}
              </p>
              <span className="text-xs font-semibold text-brand-600">{progressPct}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-ink-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-ink-100 p-5 shadow-card">
            <p className="text-xs font-medium text-ink-500">{t.stats.subjects}</p>
            <p className="text-2xl font-bold text-ink-950 mt-1">{subjects.length}</p>
            <p className="text-xs text-ink-500 mt-1">{t.stats.subjectsSub}</p>
          </div>
          <div className="rounded-2xl bg-white border border-ink-100 p-5 shadow-card">
            <p className="text-xs font-medium text-ink-500">{t.stats.live}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <p className="text-2xl font-bold text-ink-950">{t.stats.liveVal}</p>
            </div>
            <p className="text-xs text-ink-500 mt-1">{t.stats.liveSub}</p>
          </div>
        </section>

        {/* Main 2-column grid: Today's Plan + Live Exam Room */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Plan */}
          <div
            id="today-plan"
            className="lg:col-span-2 rounded-2xl bg-white border border-ink-100 p-6 shadow-card"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div>
                <h2 className="text-lg font-bold text-ink-950">{t.today.title}</h2>
                <p className="text-xs text-ink-500 mt-0.5">{t.today.subtitle}</p>
              </div>
              <span className="inline-flex items-center self-start rounded-full bg-brand-50 text-brand-700 px-3 py-1 text-xs font-semibold">
                {doneCount}/{totalTasks} {t.stats.tasksSub}
              </span>
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder={t.today.addPlaceholder}
                className="flex-1 min-w-0 rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-2.5 text-sm text-ink-950 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-brand-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                {t.today.addBtn}
              </button>
            </form>

            {tasks.length === 0 ? (
              <p className="text-sm text-ink-400 py-8 text-center">{t.today.empty}</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {tasks.map((task) => (
                  <li key={task.id} className="py-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      aria-label={task.title}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.done
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-ink-300 bg-white hover:border-brand-500"
                      }`}
                    >
                      {task.done && (
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                    <span
                      className={`flex-1 text-sm ${
                        task.done ? "line-through text-ink-400" : "text-ink-900 font-medium"
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="text-[11px] font-semibold text-ink-500 bg-ink-100 px-2 py-0.5 rounded-md">
                      {task.subject}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Live Exam Room Card */}
          <div
            id="live-room"
            className="rounded-2xl bg-white border border-ink-100 p-6 shadow-card flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t.liveCard.status}
              </div>
              <h2 className="text-lg font-bold text-ink-950 mt-3">{t.liveCard.title}</h2>
              <p className="text-sm text-ink-600 mt-1.5 leading-relaxed">
                {t.liveCard.desc}
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="mt-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink-700 mb-1.5">
                  {t.liveCard.codeLabel}
                </label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder={t.liveCard.codePlaceholder}
                  className="w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-2.5 text-sm font-medium uppercase tracking-wider text-ink-950 placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-ink-950 text-white py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                {t.liveCard.joinBtn}
              </button>
              {roomNotice && (
                <p className="text-xs text-brand-700 bg-brand-50 border border-brand-100 rounded-xl px-3 py-2">
                  {roomNotice}
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Subjects Grid */}
        <section id="subjects" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-ink-950">{t.subjects.title}</h2>
            <p className="text-xs text-ink-500 mt-0.5">{t.subjects.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subjects.map((subject) => {
              const code = subject.subject_code ?? "000";
              const accent = SUBJECT_ACCENTS[code] ?? "from-brand-500 to-brand-700";
              const papers = subject.paper_count ?? 1;
              return (
                <div
                  key={subject.id}
                  className="group rounded-2xl glass-card border border-white/80 p-5 shadow-card hover:shadow-pop hover:-translate-y-1 hover:border-brand-200 transition-all duration-200"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${accent} text-white font-bold text-xs flex items-center justify-center shadow-sm`}
                    >
                      {code}
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        subject.subject_kind === "group"
                          ? "bg-brand-50 text-brand-700"
                          : "bg-ink-100 text-ink-600"
                      }`}
                    >
                      {subject.subject_kind === "group"
                        ? t.subjects.group
                        : t.subjects.compulsory}
                    </span>
                  </div>

                  <h3 className="mt-4 font-bold text-ink-950 text-base leading-snug">
                    {lang === "bn" ? subject.name_bn : subject.name_en}
                  </h3>
                  <p className="text-xs text-ink-500 mt-0.5">
                    {lang === "bn" ? subject.name_en : subject.name_bn}
                  </p>

                  <div className="mt-4 pt-3 border-t border-ink-100 flex items-center justify-between text-xs text-ink-600 font-medium">
                    <span>
                      {papers} {papers > 1 ? t.subjects.papers : t.subjects.paper}
                    </span>
                    <span>
                      {subject.chapter_count ?? 0} {t.subjects.chapters}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Master Combination Hub */}
        <section id="master-hub" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-ink-950">{t.quick.title}</h2>
            <p className="text-xs text-ink-500 mt-0.5">{t.quick.subtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: t.quick.routineTitle, desc: t.quick.routineDesc, active: true },
              { title: t.quick.practiceTitle, desc: t.quick.practiceDesc, active: false },
              { title: t.quick.examTitle, desc: t.quick.examDesc, active: false },
              { title: t.quick.liveTitle, desc: t.quick.liveDesc, active: false },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl bg-white border border-ink-100 p-5 shadow-card flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-bold text-sm text-ink-950">{card.title}</h3>
                  <p className="text-xs text-ink-500 mt-1.5 leading-relaxed">{card.desc}</p>
                </div>
                <div className="mt-4">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      card.active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-ink-100 text-ink-500"
                    }`}
                  >
                    {card.active ? "Active" : t.quick.comingSoon}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
