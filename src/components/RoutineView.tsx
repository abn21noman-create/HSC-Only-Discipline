"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import type { Lang } from "@/lib/i18n";

interface RoutineTask {
  id: string;
  day: number;
  subjectCode: string;
  title: string;
  duration: string;
  done: boolean;
}

interface RevisionItem {
  id: string;
  topic: string;
  subjectCode: string;
  stage: number; // 0->1d, 1->3d, 2->7d, 3->21d, 4->mastered
  nextDue: string; // YYYY-MM-DD
}

const INTERVALS = [1, 3, 7, 21];
const DAYS_BN = ["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র"];
const DAYS_EN = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const SUBJECT_OPTIONS = [
  { code: "136", bn: "পদার্থবিজ্ঞান", en: "Physics" },
  { code: "137", bn: "রসায়ন", en: "Chemistry" },
  { code: "126", bn: "উচ্চতর গণিত", en: "Higher Math" },
  { code: "138", bn: "জীববিজ্ঞান", en: "Biology" },
  { code: "127", bn: "আইসিটি", en: "ICT" },
  { code: "101", bn: "বাংলা", en: "Bangla" },
  { code: "107", bn: "ইংরেজি", en: "English" },
];

const INITIAL_ROUTINE: RoutineTask[] = [
  { id: "r1", day: 0, subjectCode: "136", title: "Physics 1st Paper — Vector revision", duration: "60m", done: false },
  { id: "r2", day: 0, subjectCode: "137", title: "Chemistry 1st Paper — Periodic properties", duration: "45m", done: false },
  { id: "r3", day: 0, subjectCode: "126", title: "Higher Math 1st Paper — Matrix determinants", duration: "60m", done: false },
  { id: "r4", day: 1, subjectCode: "138", title: "Biology 1st Paper — Cell structure diagram", duration: "45m", done: false },
  { id: "r5", day: 1, subjectCode: "127", title: "ICT — Number system conversion", duration: "30m", done: false },
];

const INITIAL_REVISIONS: RevisionItem[] = [
  { id: "rev1", topic: "Vector Dot & Cross Product", subjectCode: "136", stage: 0, nextDue: new Date().toISOString().slice(0, 10) },
  { id: "rev2", topic: "Hybridization (sp³, sp², sp)", subjectCode: "137", stage: 1, nextDue: addDaysISO(2) },
];

function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const TIMER_MODES = [
  { key: "focus25", labelBn: "২৫ মি. ফোকাস", labelEn: "25m Focus", seconds: 25 * 60, isBreak: false },
  { key: "focus50", labelBn: "৫০ মি. ডিপ", labelEn: "50m Deep", seconds: 50 * 60, isBreak: false },
  { key: "break5", labelBn: "৫ মি. বিরতি", labelEn: "5m Break", seconds: 5 * 60, isBreak: true },
  { key: "break10", labelBn: "১০ মি. বিরতি", labelEn: "10m Break", seconds: 10 * 60, isBreak: true },
] as const;

export function RoutineView() {
  const [lang, setLang] = useState<Lang>("bn");
  const [activeDay, setActiveDay] = useState(0);
  const [tasks, setTasks] = useState<RoutineTask[]>(INITIAL_ROUTINE);
  const [title, setTitle] = useState("");
  const [subjectCode, setSubjectCode] = useState("136");
  const [duration, setDuration] = useState("45m");

  // Pomodoro / Focus timer state
  const [timerModeIdx, setTimerModeIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(TIMER_MODES[0].seconds);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);

  // Spaced Repetition Revision Reminders state
  const [revisions, setRevisions] = useState<RevisionItem[]>(INITIAL_REVISIONS);
  const [revTopic, setRevTopic] = useState("");
  const [revSubject, setRevSubject] = useState("136");

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const savedTasks = localStorage.getItem("hsc28_tasks");
      if (savedTasks) setTasks(JSON.parse(savedTasks));
      const savedRev = localStorage.getItem("hsc28_revisions");
      if (savedRev) setRevisions(JSON.parse(savedRev));
      const savedSessions = localStorage.getItem("hsc28_focus_sessions");
      if (savedSessions) setSessionsDone(Number(savedSessions) || 0);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("hsc28_tasks", JSON.stringify(tasks));
    } catch {
      // ignore
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem("hsc28_revisions", JSON.stringify(revisions));
    } catch {
      // ignore
    }
  }, [revisions]);

  useEffect(() => {
    try {
      localStorage.setItem("hsc28_focus_sessions", String(sessionsDone));
    } catch {
      // ignore
    }
  }, [sessionsDone]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!TIMER_MODES[timerModeIdx].isBreak) {
            setSessionsDone((c) => c + 1);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, timerModeIdx]);

  const currentMode = TIMER_MODES[timerModeIdx];
  const timerPct = Math.round(((currentMode.seconds - secondsLeft) / currentMode.seconds) * 100);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const selectMode = (idx: number) => {
    setRunning(false);
    setTimerModeIdx(idx);
    setSecondsLeft(TIMER_MODES[idx].seconds);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(currentMode.seconds);
  };

  const dayLabels = lang === "bn" ? DAYS_BN : DAYS_EN;
  const dayTasks = tasks.filter((t) => t.day === activeDay);
  const doneCount = dayTasks.filter((t) => t.done).length;
  const pct = dayTasks.length === 0 ? 0 : Math.round((doneCount / dayTasks.length) * 100);
  const todayISO = new Date().toISOString().slice(0, 10);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, day: activeDay, subjectCode, title: trimmed, duration, done: false },
    ]);
    setTitle("");
  };

  const toggleDone = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddRevision = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = revTopic.trim();
    if (!trimmed) return;
    setRevisions((prev) => [
      { id: `rev-${Date.now()}`, topic: trimmed, subjectCode: revSubject, stage: 0, nextDue: addDaysISO(INTERVALS[0]) },
      ...prev,
    ]);
    setRevTopic("");
  };

  const advanceRevision = (id: string) => {
    setRevisions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStage = item.stage + 1;
        if (nextStage >= INTERVALS.length) {
          return { ...item, stage: INTERVALS.length, nextDue: "mastered" };
        }
        return { ...item, stage: nextStage, nextDue: addDaysISO(INTERVALS[nextStage]) };
      })
    );
  };

  const removeRevision = (id: string) => {
    setRevisions((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <AppShell lang={lang} onToggleLang={() => setLang(lang === "bn" ? "en" : "bn")} activeNav="routine">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink-950">
              {lang === "bn" ? "ডেইলি ডিসিপ্লিন ও রুটিন" : "Daily Discipline & Routine"}
            </h1>
            <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
              {lang === "bn"
                ? "ফোকাস টাইমার, রিভিশন রিমাইন্ডার ও প্রতিদিনের স্টাডি প্ল্যান এক জায়গায়।"
                : "Focus timer, spaced-repetition reminders, and daily study plan in one place."}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full bg-brand-50 text-brand-700 border border-brand-100 px-3.5 py-1.5 text-xs font-semibold">
            {doneCount}/{dayTasks.length} {lang === "bn" ? "সম্পন্ন" : "done"} · {pct}%
          </div>
        </div>

        {/* Focus Timer + Revision Reminder (2 columns on laptop, stacked on mobile) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Focus / Pomodoro Timer */}
          <div className="rounded-2xl bg-white border border-ink-100 p-5 sm:p-6 shadow-card flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-ink-950">
                  {lang === "bn" ? "ফোকাস / পোমোডোরো টাইমার" : "Focus / Pomodoro Timer"}
                </h2>
                <p className="text-xs text-ink-500 mt-0.5">
                  {lang === "bn" ? "বিরতিহীন মনোযোগের জন্য টাইমার চালু করুন" : "Stay distraction-free with timed study blocks"}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold">
                {sessionsDone} {lang === "bn" ? "সেশন" : "sessions"}
              </span>
            </div>

            {/* Mode pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TIMER_MODES.map((m, idx) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => selectMode(idx)}
                  className={`px-2.5 py-2 rounded-xl border text-[11px] sm:text-xs font-semibold transition-colors ${
                    idx === timerModeIdx
                      ? m.isBreak
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-brand-600 text-white border-brand-600"
                      : "bg-ink-50 text-ink-700 border-ink-200 hover:border-brand-300"
                  }`}
                >
                  {lang === "bn" ? m.labelBn : m.labelEn}
                </button>
              ))}
            </div>

            {/* Big timer display */}
            <div className="rounded-2xl bg-gradient-to-br from-brand-50/70 to-white border border-brand-100 p-5 text-center space-y-3">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink-950 tabular-nums">
                {mins}:{secs}
              </div>
              <div className="h-2 w-full rounded-full bg-ink-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    currentMode.isBreak ? "bg-emerald-500" : "bg-brand-600"
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className={`rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-colors ${
                    running
                      ? "bg-amber-500 hover:bg-amber-600"
                      : currentMode.isBreak
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-brand-600 hover:bg-brand-700"
                  }`}
                >
                  {running
                    ? lang === "bn" ? "বিরতি" : "Pause"
                    : lang === "bn" ? "শুরু করুন" : "Start"}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  className="rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50 transition-colors"
                >
                  {lang === "bn" ? "রিসেট" : "Reset"}
                </button>
              </div>
            </div>
          </div>

          {/* Spaced Repetition Revision Reminder */}
          <div className="rounded-2xl bg-white border border-ink-100 p-5 sm:p-6 shadow-card flex flex-col gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-ink-950">
                {lang === "bn" ? "রিভিশন রিমাইন্ডার (FSRS / ১-৩-৭-২১)" : "Revision Reminder (1-3-7-21 Days)"}
              </h2>
              <p className="text-xs text-ink-500 mt-0.5">
                {lang === "bn"
                  ? "কোনো টপিক শেষ করলে যোগ করুন; নির্দিষ্ট দিন পর রিভিশন রিমাইন্ডার পাবেন।"
                  : "Log a studied topic to automatically schedule your next review interval."}
              </p>
            </div>

            <form onSubmit={handleAddRevision} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={revTopic}
                onChange={(e) => setRevTopic(e.target.value)}
                placeholder={lang === "bn" ? "টপিকের নাম লিখুন…" : "Topic studied today…"}
                className="flex-1 min-w-0 rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
              <select
                value={revSubject}
                onChange={(e) => setRevSubject(e.target.value)}
                className="sm:w-28 rounded-xl border border-ink-200 bg-ink-50/50 px-2.5 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {lang === "bn" ? s.bn : s.en}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-ink-950 text-white px-4 py-2 text-xs font-semibold hover:bg-brand-700 transition-colors"
              >
                {lang === "bn" ? "যোগ" : "Add"}
              </button>
            </form>

            {revisions.length === 0 ? (
              <p className="text-sm text-ink-400 text-center py-6">
                {lang === "bn" ? "কোনো রিভিশন টপিক নেই।" : "No revision topics added yet."}
              </p>
            ) : (
              <ul className="divide-y divide-ink-100 max-h-60 overflow-y-auto pr-1">
                {revisions.map((item) => {
                  const isMastered = item.nextDue === "mastered";
                  const isDue = !isMastered && item.nextDue <= todayISO;
                  return (
                    <li key={item.id} className="py-2.5 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${isMastered ? "text-ink-400 line-through" : "font-medium text-ink-900"}`}>
                          {item.topic}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                          <span className="text-ink-500">{item.subjectCode}</span>
                          <span
                            className={`font-semibold px-1.5 py-0.5 rounded-md ${
                              isMastered
                                ? "bg-emerald-50 text-emerald-700"
                                : isDue
                                ? "bg-amber-50 text-amber-700"
                                : "bg-brand-50 text-brand-700"
                            }`}
                          >
                            {isMastered
                              ? lang === "bn" ? "মাস্টার্ড" : "Mastered"
                              : isDue
                              ? lang === "bn" ? "আজ রিভিশন!" : "Due today!"
                              : item.nextDue}
                          </span>
                          {!isMastered && (
                            <span className="text-ink-400">
                              {INTERVALS[item.stage]}d
                            </span>
                          )}
                        </div>
                      </div>
                      {!isMastered && (
                        <button
                          type="button"
                          onClick={() => advanceRevision(item.id)}
                          className="shrink-0 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold hover:bg-emerald-100 transition-colors"
                        >
                          {lang === "bn" ? "রিভাইজড" : "Reviewed"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeRevision(item.id)}
                        className="p-1 rounded-lg text-ink-400 hover:text-rose-600 hover:bg-rose-50"
                        aria-label="Delete reminder"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Day selector strip (horizontal scroll on mobile) */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {dayLabels.map((label, idx) => {
            const count = tasks.filter((t) => t.day === idx).length;
            const selected = idx === activeDay;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setActiveDay(idx)}
                className={`shrink-0 flex flex-col items-center px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all min-w-[68px] ${
                  selected
                    ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                    : "bg-white text-ink-700 border-ink-200 hover:border-brand-300"
                }`}
              >
                <span>{label}</span>
                <span className={`text-[10px] mt-0.5 ${selected ? "text-brand-100" : "text-ink-400"}`}>
                  {count} {lang === "bn" ? "টি" : "tasks"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Add task form */}
        <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-ink-100 p-4 sm:p-5 shadow-card space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === "bn" ? "টাস্ক লিখুন (যেমন: গতিবিদ্যা অধ্যায় রিভিশন)…" : "Task title (e.g., Dynamics chapter review)…"}
              className="sm:col-span-6 rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
            />
            <select
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              className="sm:col-span-3 rounded-xl border border-ink-200 bg-ink-50/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s.code} value={s.code}>
                  {lang === "bn" ? s.bn : s.en} ({s.code})
                </option>
              ))}
            </select>
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="sm:col-span-1 rounded-xl border border-ink-200 bg-ink-50/50 px-2 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
            >
              <option value="30m">30m</option>
              <option value="45m">45m</option>
              <option value="60m">60m</option>
              <option value="90m">90m</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-2 rounded-xl bg-brand-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              {lang === "bn" ? "যোগ করুন" : "Add"}
            </button>
          </div>
        </form>

        {/* Task list */}
        <div className="rounded-2xl bg-white border border-ink-100 p-4 sm:p-6 shadow-card">
          <div className="h-2 w-full rounded-full bg-ink-100 overflow-hidden mb-4">
            <div className="h-full bg-brand-600 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>

          {dayTasks.length === 0 ? (
            <p className="text-sm text-ink-400 text-center py-10">
              {lang === "bn"
                ? "এই দিনের জন্য কোনো টাস্ক নেই। উপরের ফর্ম থেকে যোগ করুন।"
                : "No tasks scheduled for this day yet. Add one above."}
            </p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {dayTasks.map((task) => (
                <li key={task.id} className="py-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDone(task.id)}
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
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${task.done ? "line-through text-ink-400" : "text-ink-900 font-medium"}`}>
                      {task.title}
                    </p>
                    <p className="text-[11px] text-ink-500">
                      {lang === "bn" ? "কোড" : "Code"} {task.subjectCode} · {task.duration}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    className="p-1.5 rounded-lg text-ink-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    aria-label="Delete task"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
