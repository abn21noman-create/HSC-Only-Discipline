# HSC ডিসিপ্লিন — Science Only (2028)

HSC 2028 বিজ্ঞান বিভাগের শিক্ষার্থীদের জন্য একটি বাংলা স্টাডি-ডিসিপ্লিন ওয়েব অ্যাপ:
ডেইলি রুটিন ও টাস্ক, সিলেবাস ট্র্যাকার, ফোকাস টাইমার, নিজের প্রশ্নব্যাংক, বন্ধুদের
সাথে লাইভ এক্সাম রুম এবং ডিসিপ্লিন কমিটমেন্ট মোড।

## Features

- **ড্যাশবোর্ড** — স্টাডি স্ট্রিক (সেশন থেকে আসল হিসাব), আজকের টাস্ক %, discipline score, গত ৭ দিনের ফোকাস চার্ট
- **ডেইলি রুটিন** — ৬.৫ ঘণ্টার ফিক্সড রুটিন এক ক্লিকে আজকের পড়ায় যোগ (duplicate ছাড়া)
- **আজকের পড়া** — টাস্ক যোগ/সম্পন্ন/মোছা; আগের দিনের মিস হওয়া টাস্ক carry-over হয়
- **বিষয় ও অধ্যায়** — ৯টি বিষয়ের ৮০টি অধ্যায়ের অগ্রগতি (Not Started → In Progress → Completed → Revision) + HSC 2028 টার্গেট প্ল্যান (Hulkenstein Master Plan Routine PDF-এর Basic Classes + Math Solving ক্লাস গণনা অনুযায়ী ২৬৫টি ক্লাস, ৪১৫ স্টাডি-দিন): প্রতিটা অধ্যায়ের ক্লাস সংখ্যা, বোর্ড গুরুত্ব (★), কত দিনে শেষ করার লক্ষ্য, প্রতিদিনের কোটা, প্ল্যান অনুযায়ী শেষ তারিখ, আজকের প্ল্যান ও পিছিয়ে থাকার সতর্কতা; শুক্রবার নোট রিভিশন + সাপ্তাহিক এক্সাম মোড
- **ফোকাস টাইমার** — Pomodoro (25/5), Deep Focus (50/10), HSC Marathon (90/20) + সেশন লগ
- **প্রশ্নব্যাংক** — নিজের MCQ/CQ যোগ করা, বিষয় অনুযায়ী filter
- **লাইভ এক্সাম রুম** — রুম কোড দিয়ে একাধিক শিক্ষার্থী একসাথে timed exam, live
  leaderboard, tab-switch warning, উত্তরপত্র পর্যালোচনা (Supabase Realtime)
- **কমিটমেন্ট মোড** — ৫টি ডিসিপ্লিন রুল, pledge, ডেইলি রিফ্লেকশন
- **লিডারবোর্ড** — আসল Supabase `leaderboard_view` থেকে (focus minutes, streak, task completion দিয়ে score); profile না থাকলে খালি state দেখায়
- Dark/Light mode, সম্পূর্ণ mobile responsive
- **PWA** — production build-এ মোবাইলে install করা যায়, offline-এও app shell খোলে (`public/sw.js`)

## Tech Stack

React 18 · Vite 6 · Tailwind CSS 4 · Supabase (Auth + Postgres + Realtime) · Lucide icons

## Run Locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Supabase ছাড়াই অ্যাপটি চলবে — তখন সব ডেটা browser-এর `localStorage`-এ থাকবে
(Local Mode)। লগইন/ক্লাউড সিঙ্ক চালু করতে নিচের ধাপগুলো অনুসরণ করো।

## Supabase Setup (Cloud Sync + Live Room)

1. [supabase.com](https://supabase.com)-এ একটি নতুন project তৈরি করো।
2. SQL Editor-এ `supabase/schema.sql` ফাইলটি চালাও (টেবিল + Row Level Security তৈরি হবে)।
3. Authentication → Providers-এ **Email** provider চালু রাখো।
4. Project Settings → API থেকে URL ও anon key নাও।
5. `.env.example` কপি করে `.env.local` বানাও:

```bash
cp .env.example .env.local
# .env.local সম্পাদনা করে বসাও:
# VITE_SUPABASE_URL=https://your-project.supabase.co
# VITE_SUPABASE_ANON_KEY=your-anon-key
```

6. `npm run dev` পুনরায় চালাও — sidebar-এ "Supabase সংযুক্ত" দেখাবে।

> ⚠️ Anon key শুধু public. Service-role key কোডে/CSV-তে কখনো বসাবে না।

## Scripts

| Command | কাজ |
|---|---|
| `npm run dev` | Development server (`0.0.0.0:5173`) |
| `npm run build` | Production build (`dist/`) |
| `npm run preview` | Production preview (`0.0.0.0:4173`) |
| `npm test` | Date/streak utility-এর unit test (Node test runner) |

## Project Structure

```
src/
  App.jsx                  # মূল অ্যাপ, state, navigation, dashboard/tasks/leaderboard
  main.jsx                 # entry + ErrorBoundary
  data/syllabus.js         # subjects, chapters, routine, rules
  lib/
    supabase.js            # Supabase client (env থেকে, fallback: local mode)
    cloudSync.js           # tasks/syllabus/sessions/commitment ↔ Supabase sync
    dateUtils.js           # local-date key + streak হিসাব (+ tests)
  components/
    FocusTimer.jsx         # Pomodoro timer + session log
    SyllabusTracker.jsx    # chapter status tracker
    DailyRoutine.jsx       # fixed daily routine view
    QuestionBank.jsx       # MCQ/CQ admin panel (localStorage)
    LiveExamRoom.jsx       # realtime timed exam room
    CommitmentMode.jsx     # rules + pledge + reflection
    AuthModal.jsx          # Supabase email/password auth
supabase/
  schema.sql               # database schema + RLS policies
```

## Data Notes

- **Local mode:** সবকিছু `localStorage` key `hsc2028_only_discipline_v1`-এ সংরক্ষিত।
- **Cloud mode:** লগইন করলে tasks, syllabus progress, focus sessions ও commitment
  Supabase-এ sync হয়; লগইনের পর cloud snapshot local ডেটার সাথে merge হয়
  (আগে তৈরি local-only টাস্ক হারায় না)।
- তারিখ সবসময় **local date** অনুযায়ী ধরা হয় (UTC নয়), তাই রাত ১২টার পরেও
  "আজ" সঠিক থাকে।

## Known Placeholders

- কোনো mock/demo data নেই — leaderboard, task, session সব আসল (local/cloud) ডেটা থেকে; খালি হলে খালি state দেখায়।
- Live Exam Room-এ প্রশ্ন আসে শুধু প্রশ্নব্যাংক (MCQ) থেকে; প্রশ্নব্যাংক খালি হলে exam শুরু করা যায় না।
