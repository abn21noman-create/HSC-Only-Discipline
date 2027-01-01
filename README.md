# 📚 HSC Only Discipline — Science Only (2028)

HSC 2028 বিজ্ঞান বিভাগের শিক্ষার্থীদের জন্য সম্পূর্ণ ডিসিপ্লিন ও স্টাডি ট্র্যাকিং ওয়েব অ্যাপ। বাংলা UI, সুন্দর ডার্ক/লাইট মোড, মোবাইল-ফ্রেন্ডলি।

🌐 **লাইভ ডেমো:** [hsc-only-discipline.vercel.app](https://hsc-only-discipline.vercel.app)

---

## ✨ ফিচার সমূহ

### 🏠 ড্যাশবোর্ড
- স্ট্রিক কাউন্টার (কতদিন ধরে টানা পড়ছো)
- আজকের টাস্ক পারসেন্টেজ
- ডিসিপ্লিন স্কোর ও ফোকাস মিনিট
- আজকের পড়ার প্ল্যান কার্ড

### 📅 ডেইলি রুটিন
- ৬ ঘণ্টা ৩০ মিনিটের ফিক্সড রুটিন (HSC 70% + Admission 30%)
- ১ ক্লিকে আজকের পড়ায় কপি হয়
- মিস হওয়া টাস্ক অটো ক্যারি-ওভার
- শুক্রবার স্পেশাল রিভিশন মোড

### 📖 আজকের পড়া (Today's Study)
- টাস্ক যোগ/টিক/ডিলিট
- বিষয় অনুযায়ী কালার কোড
- প্রগ্রেস বার

### 📚 সিলেবাস ট্র্যাকার
- **৯টা বিষয়, ৭০টা অধ্যায়** (Physics, Chemistry, Higher Math, Biology, ICT)
- ৪-স্টেপ স্ট্যাটাস চক্র: শুরু হয়নি → চলমান → সম্পন্ন → রিভিশন
- বিষয়-ভিত্তিক প্রগ্রেস বার ও শতাংশ

### ⏱️ ফোকাস টাইমার
- **Pomodoro** (২৫/৫), **Deep Focus** (৫০/১০), **Marathon** (৯০/২০)
- সার্কুলার প্রগ্রেস রিং
- সাবজেক্ট সিলেক্ট করে সেশন লগ

### 🛡️ কমিটমেন্ট মোড
- ৫টা ডেইলি ডিসিপ্লিন রুলস
- শপথ স্বাক্ষর
- আজকের রিফ্লেকশন/নোটস

### 📡 লাইভ এক্সাম রুম
- রুম কোড দিয়ে একাধিক শিক্ষার্থী একসাথে পরীক্ষা
- **Supabase Realtime** (Presence + Broadcast)
- টাইমার (১/৩/৫/১০/১৫ মিনিট)
- ট্যাব-সুইচ অ্যান্টি-চিট ওয়ার্নিং
- লাইভ লিডারবোর্ড ও উত্তরপত্র পর্যালোচনা

### ❓ প্রশ্নব্যাংক
- নিজের MCQ (৪ অপশন + সঠিক উত্তর) যোগ করা
- সৃজনশীল প্রশ্ন (CQ) — ক/খ/গ/ঘ সহ
- বিষয় ও অধ্যায় অনুযায়ী ফিল্টার
- লাইভ এক্সাম রুমে সরাসরি ব্যবহারযোগ্য
- **১৮টি বিল্ট-ইন জীববিজ্ঞান (১ম পত্র) MCQ** — টেক্সটবুক থেকে সংগৃহীত, ব্যাখ্যাসহ

### 🏆 লিডারবোর্ড
- তোমার নিজের স্ট্রিক ও মোট ফোকাস ঘণ্টা এক নজরে
- তোমার নিজের ডিসিপ্লিন স্কোর হাইলাইট

---

## 🛠️ টেক স্ট্যাক

| অংশ | প্রযুক্তি |
|------|------------|
| ফ্রন্টএন্ড ফ্রেমওয়ার্ক | React 18 + Vite 6 |
| স্টাইলিং | Tailwind CSS 4 |
| ব্যাকএন্ড / ডাটাবেস | Supabase (PostgreSQL + Auth + Realtime) |
| অফলাইন সাপোর্ট | LocalStorage (LocalStorage Fallback) |
| আইকন | Lucide React |
| ডিপ্লয়মেন্ট | Vercel |
| ফন্ট | Hind Siliguri (বাংলা) + Inter |

---

## 🚀 লোকাল ডেভেলপমেন্ট

```bash
# রিপো ক্লোন করো
git clone https://github.com/abn21noman-create/HSC-Only-Discipline.git
cd HSC-Only-Discipline

# ডিপেন্ডেন্সি ইনস্টল
npm install

# ডেভ সার্ভার চালু
npm run dev
# ব্রাউজারে http://localhost:5173

# প্রোডাকশন বিল্ড
npm run build
npm run preview
```

### Supabase সেটআপ (ঐচ্ছিক)

Supabase ছাড়াও অ্যাপ পুরোপুরি চলে (Local Mode)। ক্লাউড সিঙ্ক চাইলে:

১. [supabase.com](https://supabase.com)-এ নতুন প্রজেক্ট খুলো
২. SQL Editor-এ `supabase/schema.sql` রান করো
৩. রিপো রুটে `.env.local` ফাইল বানাও:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-jwt-key
```

৪. আবার `npm run dev` চালাও — "Supabase ক্লাউড অ্যাকাউন্ট সংযুক্ত" মেসেজ দেখাবে

---

## 📁 ফোল্ডার স্ট্রাকচার

```
src/
├── App.jsx                  # মেইন অ্যাপ (নেভিগেশন, স্টেট, LocalStorage)
├── main.jsx                 # React root + ErrorBoundary
├── index.css                # Tailwind + কাস্টম স্টাইল
├── components/
│   ├── AuthModal.jsx        # Supabase Auth (Email/Password)
│   ├── CommitmentMode.jsx   # ডিসিপ্লিন রুলস + শপথ
│   ├── DailyRoutine.jsx     # ফিক্সড ডেইলি রুটিন
│   ├── FocusTimer.jsx       # পোমোদোরো/ডিপ ফোকাস টাইমার
│   ├── LiveExamRoom.jsx     # মাল্টি-ইউজার লাইভ এক্সাম
│   ├── QuestionBank.jsx     # MCQ/CQ অ্যাডমিন
│   └── SyllabusTracker.jsx  # অধ্যায়-ভিত্তিক প্রগ্রেস
├── data/
│   └── syllabus.js          # বিষয়, অধ্যায়, ডিফল্ট টাস্ক, রুটিন
├── lib/
│   ├── supabase.js          # Supabase ক্লায়েন্ট (ঐচ্ছিক)
│   └── cloudSync.js         # ক্লাউড সিঙ্ক ফাংশন
supabase/
└── schema.sql               # সব টেবিল + RLS policy
```

---

## 🔐 ডাটা সুরক্ষা

- Supabase **Row Level Security (RLS)** — প্রতিটা ইউজার শুধু নিজের ডাটা দেখতে/এডিট করতে পারবে
- `anon` key ব্রাউজারে এক্সপোজ হলেও সমস্যা নেই — RLS দিয়ে সুরক্ষিত
- LocalStorage ডাটা শুধু তোমার ব্রাউজারে থাকে

---

## 📄 লাইসেন্স

MIT — স্বাধীনভাবে ব্যবহার, পরিবর্তন ও বিতরণ করা যাবে।

---

**তৈরি করেছে:** HSC 2028 Science Only Community ❤️

> *"অজুহাত নয়, আজ আমি শুধু ডিসিপ্লিন বেছে নিচ্ছি।"*
