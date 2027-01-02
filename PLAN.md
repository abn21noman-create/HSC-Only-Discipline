# 🏗️ HSC Only Discipline — সম্পূর্ণ রি-আর্কিটেক্ট প্ল্যান

> লক্ষ্য: পুরনো সব কোড বাদ দিয়ে একদম শূন্য থেকে, পরিষ্কার আর্কিটেকচারে পুরো ওয়েবসাইট নতুন করে বানানো — কোনো বাগ ছাড়া, মোবাইল + ল্যাপটপে পারফেক্ট ভিউ।

---

## ১. বর্তমান অবস্থা বিশ্লেষণ (কোথায় কী আছে, কী লজিক আছে)

### পুরনো ফাইল ম্যাপ

| ফাইল | লাইন | ভিতরে যা আছে |
|------|------|---------------|
| `src/App.jsx` | ৮৫৫ | **সবকিছু**: navigation, theme, lang, streak, tasks, syllabus progress, sessions, commitment, discipline score, dashboard + tasks UI — সব এক ফাইলে |
| `src/components/LiveExamRoom.jsx` | ৮৭০ | রুম তৈরি/যোগ, Supabase Realtime (presence+broadcast), লেট-জয়নার রিব্রডকাস্ট, examId ডিডুপ, deadline টাইমার, anti-cheat, লিডারবোর্ড, উত্তর রিভিউ, হিস্ট্রি |
| `src/components/QuestionBank.jsx` | ৪২০ | MCQ/CQ ফর্ম, localStorage সেভ, বিল্ট-ইন ৩২ MCQ মার্জ, ফিল্টার, ডিলিট |
| `src/components/FocusTimer.jsx` | ২৭০ | Pomodoro/Deep/Marathon, deadline-ভিত্তিক কাউন্টডাউন, অটো ব্রেক-সুইচ, আজকের সেশন ফিল্টার |
| `src/components/AuthModal.jsx` | ২৬০ | Supabase email/password auth, বাংলা এরর অনুবাদ, Escape/backdrop ক্লোজ |
| `src/components/SyllabusTracker.jsx` | ১৫০ | ৯ বিষয়, ৭০ অধ্যায়, ৪-স্টেপ স্ট্যাটাস সাইকেল |
| `src/components/CommitmentMode.jsx` | ১০৫ | ৫ রুলস, শপথ, রিফ্লেকশন |
| `src/components/DailyRoutine.jsx` | ৮৫ | ফিক্সড রুটিন ভিউ + কপি-টু-টুডে |
| `src/lib/cloudSync.js` | ১৭০ | Supabase CRUD + merge hydration |
| `src/lib/date.js` | ২৮ | লোকাল-টাইমজোন তারিখ হেল্পার |
| `src/lib/mcq.js` | ২৮ | MCQ/CQ ভ্যালিডেটর |
| `src/data/syllabus.js` | ১৯৮ | বিষয়/অধ্যায় ডাটা, রুলস, রুটিন |
| `src/data/questions.js` | ৩৩০ | ৩২টা বিল্ট-ইন জীববিজ্ঞান MCQ |
| `supabase/schema.sql` | ৮৫ | ৫ টেবিল + RLS |

### যে সমস্যাগুলোর কারণে নতুন করে বানানো দরকার

১. **সব স্টেট `App.jsx`-এ ছড়ানো-ছিটানো** — ৮৫৫ লাইনের ফাইলে ১৫+ `useState`; কোনো কম্পোনেন্ট স্টোর ছাড়া props-খেলায় আটকে আছে
২. **Side-effect সব জায়গায় ছড়ানো** — persist, cloud sync, streak আপডেট আলাদা আলাদা জায়গায়; এক জায়গায় ঠিক করলে আরেক জায়গায় ভাঙে
৩. **একই লজিক দুই জায়গায় ডুপ্লিকেট** — রুটিন-লোড কোড দুইবার, টাস্ক-নরমালাইজ দুই জায়গায় ভিন্নভাবে
৪. **৮৭০-লাইনের এক কম্পোনেন্ট** (LiveExamRoom) — চ্যানেল, টাইমার, UI সব মিশে
৫. **প্যাচের স্তূপ** — ৬ রাউন্ড ফিক্সে সঠিক লজিক আছে, কিন্তু গোছানো ভিত নেই; নতুন ফিচার যোগ করা কষ্টকর

### যে লজিকগুলো সঠিক — নতুন আর্কিটেকচারেও রাখা হবে

- ✅ লোকাল-টাইমজোন তারিখ (UTC নয়) — স্ট্রিক ও "আজকের পড়া"
- ✅ লগইনে **merge** — অফলাইন ডাটা ক্লাউডে পুশ হয়, কখনো মুছে না যায়
- ✅ Deadline-ভিত্তিক টাইমার (থ্রটলিং-প্রুফ)
- ✅ লেট-জয়নার রিব্রডকাস্ট + examId ডিডুপ
- ✅ চলমান এক্সাম/টাইমার ট্যাব-নেভিগেশনে বেঁচে থাকে
- ✅ করাপ্ট ডাটা স্যানিটাইজ — ক্র্যাশ নেই
- ✅ localStorage keys অপরিবর্তিত (পুরনো ইউজারের ডাটা হারাবে না)

---

## ২. নতুন আর্কিটেকচার

### ডিরেক্টরি স্ট্রাকচার

```
src/
├── main.jsx                    # React root + ErrorBoundary
├── App.jsx                     # শেল: লেআউট, নেভিগেশন, থিম, ভাষা, auth listener
├── index.css                   # Tailwind + ডিজাইন টোকেন + মোবাইল পলিশ
├── store/
│   └── store.jsx               # ⭐ কেন্দ্রীয় স্টোর: pure reducer + command লেয়ার + effects
├── lib/                        # ফ্রেমওয়ার্ক-মুক্ত ইউটিলিটি (টেস্টেবল)
│   ├── date.js                 # todayKey / dateKeyOf / diffDays (লোকাল TZ)
│   ├── id.js                   # uid() — কলিশন-প্রুফ আইডি
│   ├── mcq.js                  # ভ্যালিডেটর + Fisher-Yates shuffle
│   ├── storage.js              # নিরাপদ localStorage read/write
│   ├── supabase.js             # Supabase ক্লায়েন্ট (ঐচ্ছিক)
│   ├── sync.js                 # ক্লাউড সিঙ্ক সার্ভিস (শুধু I/O, কোনো UI না)
│   ├── tasks.js                # টাস্ক নরমালাইজ/মার্জ (এক জায়গায়, একবারই)
│   └── score.js                # discipline score হিসাব
├── data/                       # স্ট্যাটিক ডাটা
│   ├── syllabus.js             # ৯ বিষয় · ৭০ অধ্যায় · রুলস · রুটিন
│   └── questions.js            # ৩২ বিল্ট-ইন MCQ (ব্যাখ্যাসহ)
├── components/                 # শেয়ার্ড UI
│   ├── ui.jsx                  # Card / SectionTitle / EmptyState
│   └── AuthModal.jsx           # Supabase auth
└── features/                   # প্রতি ফিচার এক ফোল্ডার
    ├── dashboard/Dashboard.jsx
    ├── routine/Routine.jsx
    ├── tasks/Tasks.jsx
    ├── syllabus/Syllabus.jsx
    ├── questions/QuestionBank.jsx
    ├── focus/FocusTimer.jsx
    ├── commitment/Commitment.jsx
    ├── leaderboard/Leaderboard.jsx
    └── exam/
        ├── ExamRoom.jsx        # শুধু UI + ফেজ মেশিন
        └── useRoomChannel.js   # Realtime হুক (চ্যানেল/presence/ব্রডকাস্ট)
```

### ডাটা-ফ্লো (একমুখী, প্রেডিক্টেবল)

```
UI (features) ──commands──▶ Store ──pure reducer──▶ নতুন State
                                │                        │
                                │                        ├─▶ localStorage persist (এক জায়গায়)
                                └─cloud sync (এক জায়গায়)─┘▶ Supabase
```

- **Reducer ১০০% pure** — কোনো side-effect নেই → StrictMode-এ ডাবল-রাইট অসম্ভব
- **Commands** = একমাত্র মিউটেশন পথ: dispatch + sync + streak, সব এক জায়গায়
- **Features** শুধু `useStore()` পড়ে + `commands` ডাকে — props-খেলা শেষ

### কেন্দ্রীয় স্টেট মডেল

```js
{
  tasks: [{ id, title, subject, durationMin, completed, taskDate, missed }],
  syllabusProgress: { [chapterId]: 'not_started'|'in_progress'|'completed'|'revision' },
  sessions: [{ id, subject, minutes, mode, completedAt }],
  commitment: { checkedRules: [], pledgeSigned: false, reflection: '' },
  streak: { count, lastDate },   // লোকাল তারিখ
  user: null | supabaseUser,
}
```

**এফেমারাল (লোকাল) স্টেট** — গ্লোবাল স্টোরে *যাবে না*: এক্সাম রুমের ফেজ/উত্তর/লিডারবোর্ড, টাইমারের চলমান সেকেন্ড, ফর্মের ইনপুট। এগুলো ফিচারের নিজস্ব state।

### ট্যাব-মাউন্টিং নীতি

- **Persistent (CSS-hidden)**: লাইভ এক্সাম, ফোকাস টাইমার, প্রশ্নব্যাংক — চলমান অবস্থা নেভিগেশনে মরে না
- **Conditional**: ড্যাশবোর্ড, রুটিন, আজকের পড়া, সিলেবাস, কমিটমেন্ট, লিডারবোর্ড — হালকা ভিউ, মাউন্ট/আনমাউন্ট ঠিক আছে

---

## ৩. ফিচার-বাই-ফিচার লজিক স্পেক

| ফিচার | মূল লজিক |
|-------|----------|
| **ড্যাশবোর্ড** | স্ট্রিক (লোকাল-ডেট diff), টাস্ক %, বিষয়/অধ্যায় সংখ্যা, লাইভ রুম স্ট্যাটাস; দ্রুত টাস্ক যোগ; `disciplineScore = task%×0.4 + rules×40 + pledge×20` |
| **আজকের পড়া** | শুধু আজকের টাস্ক + মিসড ক্যারি-ওভার; টগলে streak mark + sync; ডিলিটে sync; রুটিন লোড = সিঙ্ক-আগে-আইডি-পরে + ডুপ্লিকেট-প্রুফ + ডাবল-ক্লিক গার্ড |
| **ডেইলি রুটিন** | ফিক্সড ৬.৫ ঘণ্টা রুটিন ভিউ; ১ ক্লিকে আজকের পড়ায় |
| **সিলেবাস** | ৪-স্টেট সাইকেল; ক্লাউডে upsert; কমপ্লিটে streak |
| **প্রশ্নব্যাংক** | বিল্ট-ইন ৩২ + নিজের MCQ/CQ; sanitize; ব্যাখ্যা; কাস্টম-ই ডিলিটেবল |
| **ফোকাস টাইমার** | Deadline ঘড়ি; শেষ হলে অটো লগ + অটো ব্রেক-সুইচ; "আজকের সেশন" লোকাল-ডেট ফিল্টার |
| **কমিটমেন্ট** | রুলস টগল → ডিবাউন্স ক্লাউড সেভ; শপথ; রিফ্লেকশন |
| **লাইভ এক্সাম** | রুম কোড (HSC-XXXX); presence; হোস্ট ব্রডকাস্ট; লেট-জয়নার রি-ব্রডকাস্ট; examId ডিডুপ; deadline ঘড়ি; anti-cheat; লিডারবোর্ড (NaN-safe); হিস্ট্রি (রুম-ভিত্তিক, সর্বোচ্চ ১০); লোকাল মোড ফলব্যাক |
| **লিডারবোর্ড** | নিজের স্ট্যাট + সংরক্ষিত এক্সাম ফলাফল |
| **Auth** | Supabase email/password; বাংলা এরর; লগইনে merge-hydrate |

---

## ৪. কম্প্যাটিবিলিটি গ্যারান্টি

| জিনিস | অবস্থা |
|-------|--------|
| localStorage keys (`hsc2028_only_discipline_v1`, `hsc2028_streak_info`, `hsc2028_theme`, `hsc2028_custom_mcqs`, `hsc2028_custom_cqs`, `hsc2028_exam_name`, `hsc2028_live_exam_history`) | ✅ হুবহু এক — পুরনো ডাটা নিরাপদ |
| Supabase schema (৫ টেবিল + RLS) | ✅ অপরিবর্তিত |
| ৩২ বিল্ট-ইন MCQ | ✅ অপরিবর্তিত |
| ডিজাইন ল্যাঙ্গুয়েজ (নীল গ্রেডিয়েন্ট, ডার্ক মোড, কার্ড UI) | ✅ ধরে রাখা + পলিশ |

## ৫. ভেরিফিকেশন প্ল্যান

প্রতিটা স্টেপে: `npm run build` → lib ইউনিট-টেস্ট (date/mcq/tasks/score) → ডেভ সার্ভার স্মোক (সব মডিউল HTTP 200) → কমিট → PR → merge।
