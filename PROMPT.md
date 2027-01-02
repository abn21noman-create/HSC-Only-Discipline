# PROMPT — Build "HSC 2028 · Discipline OS"

Copy-paste this entire prompt into any AI coding tool. It is fully self-contained.

---

## ROLE & GOAL

You are a senior full-stack developer. Build a complete, production-ready, mobile-first web application called **"HSC 2028 · Discipline OS"** — a discipline-first study operating system for a Bangladeshi HSC 2028 science student. This is NOT a generic study app: every screen exists to enforce daily discipline (fixed routine, rules, pledge, streak) or to measure exam readiness (syllabus coverage, focus time, mock tests, live exams with friends). The owner is a Bengali-speaking student who will also invite friends to live exams.

## LANGUAGE

- ALL user-facing text must be in Bengali (বাংলা). Technical loanwords (MCQ, PWA) may stay English.
- App title: `Discipline OS — HSC 2028 (শুধু শৃঙ্খলা)`
- Use Google Fonts: **Hind Siliguri** (Bengali) + **Inter** (Latin/numbers). Timers use tabular numbers.

## TECH STACK (required, no substitutes)

- Vite 6 + React 18, plain JavaScript + JSX (NO TypeScript)
- Tailwind CSS v4 (via `@tailwindcss/vite`)
- `@supabase/supabase-js` v2 (auth + Postgres + Realtime)
- `lucide-react` for icons
- `vite-plugin-pwa` (generateSW, autoUpdate)
- Deployable to Vercel as a static Vite build (`npm run build` → `dist/`)
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. If absent, the app must still fully work in **local-only mode** (localStorage persistence, solo exam rooms) — never crash, never show empty errors.

## BRAND & DESIGN SYSTEM

- Primary gradient: violet-600 → fuchsia-500 (`#7c3aed` → `#d946ef`). Midnight dark background `#0f0a1e`.
- Semantic colors: amber = streak/fire, emerald = success/done, rose = danger/late/weak.
- Look: "glass" cards (semi-transparent `bg-white/70`-style surfaces, `backdrop-blur`, `rounded-3xl`, subtle borders `border-white/30`), a soft mesh-gradient page background, small rise-in animation on view change.
- Navigation: desktop = sticky top navbar with pill links; mobile = fixed bottom bar with exactly 8 tabs (icons + tiny Bengali labels). Login button/avatar top-right opens an auth modal.
- Dark + light mode, persisted in `localStorage` key `hsc2028_theme`; apply before first paint via an inline `<script>` in `index.html` (no flash).

## EXAM TARGET

HSC exam begins **2028-06-18**. Home screen shows a live countdown in days from today (local timezone).

## ACADEMIC CONTENT (keep exactly; all chapter titles in Bengali)

- **9 subjects, 70 chapters total** (Bangladesh national curriculum, science):
  1. পদার্থবিজ্ঞান ১ম পত্র — 10 chapters (ভৌত জগৎ ও পরিমাপ, ভেক্টর, গতিবিদ্যা, নিউটনিয়ান বলবিদ্যা, কাজ শক্তি ও ক্ষমতা, মহাকর্ষ ও অভিকর্ষ, পদার্থের গাঠনিক ধর্ম, পর্যাবৃত্ত গতি, তরঙ্গ, আদর্শ গ্যাস ও গ্যাসের গতিতত্ত্ব)
  2. পদার্থবিজ্ঞান ২য় পত্র — 10 chapters (তাপগতিবিদ্যা, স্থির তড়িৎ, চল তড়িৎ, তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব, তড়িৎচৌম্বকীয় আবেশ ও পরিবর্তী প্রবাহ, জ্যামিতিক আলোকবিজ্ঞান, ভৌত আলোকবিজ্ঞান, আধুনিক পদার্থবিজ্ঞানের সূচনা, পরমাণুর মডেল ও নিউক্লিয়ার পদার্থবিজ্ঞান, সেমিকন্ডাক্টর ও ইলেকট্রনিক্স)
  3. রসায়ন ১ম পত্র — 5 chapters (ল্যাবরেটরির নিরাপদ ব্যবহার, গুণগত রসায়ন, মৌলের পর্যাবৃত্ত ধর্ম ও রাসায়নিক বন্ধন, রাসায়নিক পরিবর্তন, কর্মমুখী রসায়ন)
  4. রসায়ন ২য় পত্র — 5 chapters
  5. উচ্চতর গণিত ১ম পত্র — 10 chapters
  6. উচ্চতর গণিত ২য় পত্র — 10 chapters
  7. জীববিজ্ঞান ১ম পত্র — 10 chapters
  8. জীববিজ্ঞান ২য় পত্র — 10 chapters
  9. তথ্য ও যোগাযোগ প্রযুক্তি — 1 combined chapter set
  (Fill correct Bengali chapter names for items 4–9 from the NCTB curriculum.)
- **Built-in MCQ bank: exactly 32 questions** (14 Physics, 6 Chemistry, 6 Higher Math, 3 Biology, 3 ICT). Each question: `{ id, subject, q, options: [4 strings], answer: 0–3 }`. Bengali questions, mixed difficulty.
- **Daily routine — 8 fixed blocks** (loadable into today's tasks with one click):
  - সকাল 06:00–07:00: দাগানো মূল বই 2–3 পৃষ্ঠা + 10টি MCQ (জীববিজ্ঞান ১ম পত্র, 60 মি)
  - সকাল 07:00–07:30: গদ্য/পদ্য 1/3 অংশ বা ব্যাকরণ + 10টি MCQ (বাংলা, 30 মি)
  - সন্ধ্যা 06:00–07:15: বেসিক + সূত্র (45 মি.) + 1টি CQ ও 3–4টি অ্যাডমিশন ম্যাথ (পদার্থবিজ্ঞান ১ম পত্র, 75 মি)
  - রাত 07:30–08:45: 4–5টি বোর্ড ম্যাথ + শর্টকাট ট্রিক ও 10টি MCQ (উচ্চতর গণিত ১ম পত্র, 75 মি)
  - রাত 09:15–10:30: বিক্রিয়া/কনসেপ্ট + 15টি MCQ প্র্যাকটিস (রসায়ন ১ম পত্র, 75 মি)
  - রাত 10:30–11:00: Passage/Vocab + Grammar ও 10টি প্র্যাকটিস (ইংরেজি, 30 মি)
  - রাত 11:15–11:45: 1টি ছোট টপিক (HTML/C/সংখ্যা পদ্ধতি) + 5টি প্র্যাকটিস (তথ্য ও যোগাযোগ প্রযুক্তি, 30 মি)
  - রাত 11:45–12:00: ডেইলি ক্লোজিং — ভুল নোট ও পরের দিনের টার্গেট (রিভিশন ও পরিকল্পনা, 15 মি)
  Loading the routine REPLACES today's routine-type tasks but keeps (a) manually added pending tasks and (b) completed tasks. Double-click must not duplicate.
- **5 discipline rules** (checklist): ফোন অন্য রুমে/Airplane Mode; প্রতিদিন অন্তত ৬ ঘণ্টা Deep Focus; সোশ্যাল মিডিয়া/রিলস দিনে সর্বোচ্চ ২০ মিনিট; ক্লাসের নোট সেই দিনেই রিভিশন; অন্তত ২৫টি MCQ বা ১০টি সৃজনশীল প্রতিদিন।
- **Student pledge (Bengali, shown as a styled quote):** "আমি অঙ্গীকার করছি — HSC 2028-এ আমার লক্ষ্য পূরণ করার জন্য আমি প্রতিদিন শৃঙ্খলার সাথে পড়বো। ফোন, রিলস আর অমনোযোগকে দূরে রাখবো। একদিনও থামবো না, হাল ছাড়বো না। ইনশাআল্লাহ, আমি পারবো।" — with a sign button.

## THE 8 SCREENS (desktop nav + mobile bottom tabs, same order)

1. **হোম (Home)** — hero gradient card with greeting, countdown pill (`⏳ পরীক্ষার আর মাত্র N দিন`), streak pill, chapters-done pill; 4 metric cards (discipline score, today's tasks done/total, total focus minutes, pledge status); "আজকের ড্রিল" card with progress ring + quick-action buttons (tasks / focus timer / mock test / pledge) + "রুটিন লোড" button; 3 clickable preview cards (syllabus tracker, leaderboard, exam hall).
2. **পড়া (Study/Tasks)** — add-task form (title, subject select, minutes select 15/25/45/60/90); check-toggle, delete; one-click routine load; a red panel "⚠️ আগের দিনের Nটা কাজ পড়ে আছে" for overdue pending tasks (marked `late`); pending/done segment tabs; routine tasks get a "রুটিন" tag.
3. **ট্র্যাক (Syllabus tracker)** — subject accordions, all 70 chapters with 4-state segmented status control: শুরু হয়নি → চলছে → শেষ ✅ → রিভিশন 🔁; per-subject progress % + bar and a total progress card. Stronger status always wins when merging.
4. **ফোকাস (Focus timer)** — presets পোমোডোরো ২৫ / ডিপ ৫০ / ম্যারাথন ৯০ / ব্রেক ৫; optional subject select (disabled while running); giant mm:ss countdown; start/pause/reset; a completed focus session is logged EXACTLY ONCE (per-subject stats, total minutes). Session completion also marks the streak.
5. **মক (Mock test + question bank) — the flagship feature:**
   - Setup: subject filter (all/one) + question count (5/10/15/20/30) from pool = built-in 32 + user's custom MCQs; duration = 1 min/question.
   - Runner: one question per screen, ক/খ/গ/ঘ lettered options, question-dot grid navigation (answered = green), prev/next, submit button with confirm dialog showing unanswered count, top bar with live countdown (turns red under 30s) + tab counter, auto-submit at zero.
   - Result: big % score (emerald ≥80, amber ≥60, rose <60), correct/wrong/skipped/time, per-subject accuracy bars, full answer-sheet review (each option labeled; correct shown green "← সঠিক", user's wrong pick red "← তোমার উত্তর").
   - **Weakness analysis:** aggregate ALL past mock runs per subject, sorted weakest-first; subjects with accuracy <60% get a red "📌 আগে ধরো" panel with study advice. Each run is saved newest-first (max 50) with `{id, at, count, correct, wrong, skipped, scorePct, subjectStats, weak[], usedSec}`.
   - Custom MCQ form: question, 4 options (tap a letter to mark the correct one), optional subject; validate before save (non-empty question, exactly 4 non-empty options, answer 0–3); invalid entries never render.
6. **হল (Live exam hall)** — name input (per-account synced); **Create room** (code `HSC-####`, host) vs **Join room** (code input, uppercase). Host configures subject/count/duration (1/3/5/10/15 min) from the same MCQ pool. One Supabase Realtime channel per room `hsc-live-room-<CODE>` with presence + 3 broadcast events:
   - `start_exam` → host strips the answer key and broadcasts `{examId, durationMin, subject, questions}` (questions WITHOUT `answer`); every client starts.
   - `submit_score` → participants send RAW answer pairs `[[questionId, chosenIdx], ...]` + timeSec + tabWarnings to the host.
   - `exam_result` → host grades all raw submissions against the private key, publishes the sorted board (score desc, timeSec asc) plus the questions WITH the key for review.
   - Presence `join` → host re-broadcasts the running exam so late joiners can start; receivers dedupe by `examId`.
   - Anti-cheat: `visibilitychange` while hidden increments a per-exam tab-switch warning counter, shown in results.
   - Room result board is saved to history per room code (max 10) on ALL clients. Without Supabase env: local solo practice mode (self presence, instant grading).
7. **শপথ (Pledge)** — the 5 rules as toggleable cards (check = green), pledge quote + sign button (once signed shows ✅ state), reflection textarea (debounced autosave), plus a card showing the rules+pledge part of the discipline score.
8. **র‍্যাংক (Leaderboard)** — your own score card (score + streak/focus/chapters/rules pills, prompt to log in if logged out) + cloud leaderboard top 100 with 🥇🥈🥉 podium styling and a "তুমি" pill for yourself (local row included when not logged in).

## DISCIPLINE SCORE (exact formula)

```
score = clamp(round(0.4 × taskPct + 0.4 × (rulesDone / 5 × 100) + 0.2 × (pledgeSigned ? 100 : 0)), 0, 100)
```
where `taskPct` = percent of today's tasks completed (0 when there are none).

## STREAK (fire)

Marked on the FIRST qualifying action of each day (task completed, chapter → completed/revision, focus session finished, rule toggled, pledge signed). Consecutive day → +1; gap of >1 day → reset to 1; same-day marks keep it unchanged. Persisted as `{count, lastDate}`; cloud-synced; on merge, the longer/recent streak wins.

## SUPABASE BACKEND

- Auth: email+password sign-up (with `full_name` metadata), sign-in, password-reset email, session restore + `onAuthStateChange`, auth modal with Bengali error mapping.
- Postgres tables — every table has `user_id uuid` + RLS enabling ONLY "users manage their own rows":
  - `daily_tasks(id uuid pk, user_id, title text, subject text, duration_min int, completed bool, task_date date, missed bool, created_at)`
  - `syllabus_progress(user_id, chapter_id, status)` (unique per user+chapter)
  - `focus_sessions(id, user_id, subject, duration_min, completed_at)`
  - `commitment_logs(user_id, log_date, rules_checked jsonb, pledge_signed bool, reflection text)` — one row per day
  - `user_kv(user_id, key, value jsonb)` — stores: `custom_mcqs`, `custom_cqs`, `exam_name`, `exam_history`, `mock_history`, `streak`
  - `leaderboard_entries(user_id unique, name, score int clamp 0–100, streak, focus_min, chapters_completed, updated_at)` — upsert per user, ordered by score
- Provide `supabase/schema.sql` that creates all of this idempotently (`create table if not exists`, policies checked-then-created).

## SYNC MODEL (very important)

- The app works fully offline-first. Local storage is written on every change; cloud writes are fire-and-forget behind the same command functions.
- **On login: pull cloud, merge, push local-only items up.** Rules: tasks merge by `title|done|day` identity (cloud stays, local extras pushed then re-id-swapped, NO duplicates); syllabus chapters: stronger status wins; focus sessions: union by `subject|minutes|at`; pledge: OR of signed, union of rules; kv fields: union by id; streak: the one with the later/matching-higher date.
- Product promise: **"জার যে অ্যাকাউন্ট থাকবে, তার সব ডাটা ওই অ্যাকাউন্টে থাকবে"** — logging in on a new device restores everything.
- Stable localStorage keys (do not change): `hsc2028_only_discipline_v1` (tasks, syllabusProgress, sessions, checkedRules, pledgeSigned, reflection, streak), `hsc2028_streak_info`, `hsc2028_custom_mcqs`, `hsc2028_custom_cqs`, `hsc2028_exam_name`, `hsc2028_live_exam_history`, `hsc2028_mock_history`, `hsc2028_theme`.

## SECURITY RULES (non-negotiable)

1. The live-exam answer key NEVER travels to participants while the exam runs. Only the host grades. Raw answers only.
2. Scores are never self-reported; leaderboard scores clamped 0–100.
3. RLS on every table; only the anon key in the client.

## PWA

- Installable manifest: name `HSC 2028 · Discipline OS`, short_name `Discipline OS`, theme `#7c3aed`, background `#0f0a1e`, standalone, icons 192 + 512 + maskable-512 + apple-touch-180 + favicon.svg + og.png (1200×630 share image, English text on artwork to avoid font issues).
- Service worker: precache app assets; Google Fonts CacheFirst; **NEVER cache Supabase API traffic**.

## ARCHITECTURE (folder layout)

```
src/core    util.js (local-TZ day keys 'YYYY-MM-DD', daysBetween, addDaysKey with leap years, uid, clamp, Fisher-Yates shuffle, disciplineScore, countdownDays)
            supabase.js (client or null + cloudOn flag)   quiz.js (isValidMcq/isValidCq, cleanMcqs/cleanCqs, stripKey, grade(pairs,keyed), pickQuestions(pool,n))
            cloud.js (pure async I/O: pullAll, pushTask, setTaskState, removeTask, putChapter, putSession, putPledge, putKv, pullKv, pullBoard, pushBoard — every call safe/no-op without a user)
            store.jsx (AppProvider: useReducer with PURE reducer, side effects in command functions only; actions namespaced 'study/*','track/*','focus/*','pledge/*','locker/*','fire/*','me/set')
src/data    curriculum.js (SUBJECTS/70 chapters, RULES, ROUTINE, EXAM_TARGET)   bank.js (QUIZ_BANK 32 MCQs)
src/ui      kit.jsx (Panel, Metric, Ring, Bar, Pill, Seg, Empty, Btn)   Auth.jsx (modal)
src/views   Home.jsx, Study.jsx, Track.jsx, Focus.jsx, Bank.jsx, Hall.jsx, Pledge.jsx, Rank.jsx
src/App.jsx (nav + session wiring)   src/main.jsx (ErrorBoundary + AppProvider)
```

## ACCEPTANCE CRITERIA (the build is done only when ALL pass)

1. `npm run build` succeeds; `npm test` (pure-logic suite) passes covering: 32 MCQs all valid + unique ids; score-formula edge cases (perfect→100, zero→0, clamped high/low); date rollover across months + leap years; `stripKey` removes `answer`; `grade` counts correct/wrong and tolerates junk; sanitizers drop corrupted entries.
2. Every screen fully usable with NO Supabase env (local mode, solo exam rooms).
3. With env: sign-up/sign-in/reset, offline→login merge without duplicates, live two-client room flow works (host + participant).
4. At 360px width the 8-tab bottom bar is usable; desktop shows the top nav.
5. All text Bengali, no missing-glyph boxes; dark and light mode both correct.

Now build the entire app from scratch: scaffold, all files, schema.sql, icons script, and a README (Bengali) with run instructions.
