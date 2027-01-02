// HSC 2028 Science — full curriculum, daily routine, discipline rules.
// Content: national curriculum (৯ বিষয় · ৭০ অধ্যায়)

export const EXAM_TARGET = '2028-06-18' // HSC final (approx board start)

export const SUBJECTS = [
  {
    id: 'phy1',
    code: 'PHY-1',
    name: 'পদার্থবিজ্ঞান ১ম পত্র',
    en: 'Physics 1st Paper',
    hue: 'sky',
    chapters: [
      { id: 'phy1-1', no: 1, title: 'ভৌত জগৎ ও পরিমাপ' },
      { id: 'phy1-2', no: 2, title: 'ভেক্টর' },
      { id: 'phy1-3', no: 3, title: 'গতিবিদ্যা' },
      { id: 'phy1-4', no: 4, title: 'নিউটনিয়ান বলবিদ্যা' },
      { id: 'phy1-5', no: 5, title: 'কাজ, শক্তি ও ক্ষমতা' },
      { id: 'phy1-6', no: 6, title: 'মহাকর্ষ ও অভিকর্ষ' },
      { id: 'phy1-7', no: 7, title: 'পদার্থের গাঠনিক ধর্ম' },
      { id: 'phy1-8', no: 8, title: 'পর্যাবৃত্ত গতি' },
      { id: 'phy1-9', no: 9, title: 'তরঙ্গ' },
      { id: 'phy1-10', no: 10, title: 'আদর্শ গ্যাস ও গ্যাসের গতিতত্ত্ব' },
    ],
  },
  {
    id: 'phy2',
    code: 'PHY-2',
    name: 'পদার্থবিজ্ঞান ২য় পত্র',
    en: 'Physics 2nd Paper',
    hue: 'indigo',
    chapters: [
      { id: 'phy2-1', no: 1, title: 'তাপগতিবিদ্যা' },
      { id: 'phy2-2', no: 2, title: 'স্থির তড়িৎ' },
      { id: 'phy2-3', no: 3, title: 'চল তড়িৎ' },
      { id: 'phy2-4', no: 4, title: 'তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব' },
      { id: 'phy2-5', no: 5, title: 'তড়িৎচৌম্বকীয় আবেশ ও পরিবর্তী প্রবাহ' },
      { id: 'phy2-6', no: 6, title: 'জ্যামিতিক আলোকবিজ্ঞান' },
      { id: 'phy2-7', no: 7, title: 'ভৌত আলোকবিজ্ঞান' },
      { id: 'phy2-8', no: 8, title: 'আধুনিক পদার্থবিজ্ঞানের সূচনা' },
      { id: 'phy2-9', no: 9, title: 'পরমাণুর মডেল ও নিউক্লিয়ার পদার্থবিজ্ঞান' },
      { id: 'phy2-10', no: 10, title: 'সেমিকন্ডাক্টর ও ইলেকট্রনিক্স' },
    ],
  },
  {
    id: 'chem1',
    code: 'CHEM-1',
    name: 'রসায়ন ১ম পত্র',
    en: 'Chemistry 1st Paper',
    hue: 'emerald',
    chapters: [
      { id: 'chem1-1', no: 1, title: 'ল্যাবরেটরির নিরাপদ ব্যবহার' },
      { id: 'chem1-2', no: 2, title: 'গুণগত রসায়ন' },
      { id: 'chem1-3', no: 3, title: 'মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন' },
      { id: 'chem1-4', no: 4, title: 'রাসায়নিক পরিবর্তন' },
      { id: 'chem1-5', no: 5, title: 'কর্মমুখী রসায়ন' },
    ],
  },
  {
    id: 'chem2',
    code: 'CHEM-2',
    name: 'রসায়ন ২য় পত্র',
    en: 'Chemistry 2nd Paper',
    hue: 'teal',
    chapters: [
      { id: 'chem2-1', no: 1, title: 'পরিবেশ রসায়ন' },
      { id: 'chem2-2', no: 2, title: 'জৈব রসায়ন' },
      { id: 'chem2-3', no: 3, title: 'পরিমাণগত রসায়ন' },
      { id: 'chem2-4', no: 4, title: 'তড়িৎ রসায়ন' },
      { id: 'chem2-5', no: 5, title: 'অর্থনৈতিক রসায়ন' },
    ],
  },
  {
    id: 'math1',
    code: 'MATH-1',
    name: 'উচ্চতর গণিত ১ম পত্র',
    en: 'Higher Math 1st Paper',
    hue: 'amber',
    chapters: [
      { id: 'math1-1', no: 1, title: 'ম্যাট্রিক্স ও নির্ণায়ক' },
      { id: 'math1-2', no: 2, title: 'ভেক্টর' },
      { id: 'math1-3', no: 3, title: 'সরলরেখা' },
      { id: 'math1-4', no: 4, title: 'বৃত্ত' },
      { id: 'math1-5', no: 5, title: 'বিন্যাস ও সমাবেশ' },
      { id: 'math1-6', no: 6, title: 'ত্রিকোণমিতিক অনুপাত' },
      { id: 'math1-7', no: 7, title: 'সংযুক্ত কোণের ত্রিকোণমিতিক অনুপাত' },
      { id: 'math1-8', no: 8, title: 'ফাংশন ও ফাংশনের লেখচিত্র' },
      { id: 'math1-9', no: 9, title: 'অন্তরীকরণ' },
      { id: 'math1-10', no: 10, title: 'যোগজীকরণ' },
    ],
  },
  {
    id: 'math2',
    code: 'MATH-2',
    name: 'উচ্চতর গণিত ২য় পত্র',
    en: 'Higher Math 2nd Paper',
    hue: 'orange',
    chapters: [
      { id: 'math2-1', no: 1, title: 'বাস্তব সংখ্যা ও অসমতা' },
      { id: 'math2-2', no: 2, title: 'যোগাশ্রয়ী প্রোগ্রাম' },
      { id: 'math2-3', no: 3, title: 'জটিল সংখ্যা' },
      { id: 'math2-4', no: 4, title: 'বহুপদী ও বহুপদী সমীকরণ' },
      { id: 'math2-5', no: 5, title: 'দ্বিপদী বিস্তৃতি' },
      { id: 'math2-6', no: 6, title: 'কণিক' },
      { id: 'math2-7', no: 7, title: 'বিপরীত ত্রিকোণমিতিক ফাংশন' },
      { id: 'math2-8', no: 8, title: 'স্থিতিবিদ্যা' },
      { id: 'math2-9', no: 9, title: 'সমতলে বস্তুকণার গতি' },
      { id: 'math2-10', no: 10, title: 'বিস্তার পরিমাপ ও সম্ভাবনা' },
    ],
  },
  {
    id: 'bio1',
    code: 'BIO-1',
    name: 'জীববিজ্ঞান ১ম পত্র',
    en: 'Biology 1st Paper (Botany)',
    hue: 'lime',
    chapters: [
      { id: 'bio1-1', no: 1, title: 'কোষ ও এর গঠন' },
      { id: 'bio1-2', no: 2, title: 'কোষ বিভাজন' },
      { id: 'bio1-4', no: 4, title: 'অণুজীব' },
      { id: 'bio1-7', no: 7, title: 'নগ্নবীজী ও আবৃতবীজী উদ্ভিদ' },
      { id: 'bio1-8', no: 8, title: 'টিস্যু ও টিস্যুতন্ত্র' },
      { id: 'bio1-9', no: 9, title: 'উদ্ভিদ শারীরতত্ত্ব' },
      { id: 'bio1-11', no: 11, title: 'জীবপ্রযুক্তি' },
    ],
  },
  {
    id: 'bio2',
    code: 'BIO-2',
    name: 'জীববিজ্ঞান ২য় পত্র',
    en: 'Biology 2nd Paper (Zoology)',
    hue: 'rose',
    chapters: [
      { id: 'bio2-1', no: 1, title: 'প্রাণীর বিভিন্নতা ও শ্রেণিবিন্যাস' },
      { id: 'bio2-2', no: 2, title: 'প্রাণীর পরিচিতি' },
      { id: 'bio2-3', no: 3, title: 'মানব শারীরতত্ত্ব: পরিপাক ও শোষণ' },
      { id: 'bio2-4', no: 4, title: 'রক্ত ও সংবহন' },
      { id: 'bio2-5', no: 5, title: 'শ্বসন ও শ্বাসক্রিয়া' },
      { id: 'bio2-7', no: 7, title: 'চলন ও অঙ্গচালনা' },
      { id: 'bio2-11', no: 11, title: 'জিনতত্ত্ব ও বিবর্তন' },
    ],
  },
  {
    id: 'ict',
    code: 'ICT',
    name: 'তথ্য ও যোগাযোগ প্রযুক্তি',
    en: 'ICT',
    hue: 'violet',
    chapters: [
      { id: 'ict-1', no: 1, title: 'বিশ্ব ও বাংলাদেশ প্রেক্ষিত' },
      { id: 'ict-2', no: 2, title: 'কমিউনিকেশন সিস্টেমস ও নেটওয়ার্কিং' },
      { id: 'ict-3', no: 3, title: 'সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস' },
      { id: 'ict-4', no: 4, title: 'ওয়েব ডিজাইন পরিচিতি ও HTML' },
      { id: 'ict-5', no: 5, title: 'প্রোগ্রামিং ভাষা (C)' },
      { id: 'ict-6', no: 6, title: 'ডেটাবেস ম্যানেজমেন্ট সিস্টেম' },
    ],
  },
]

export const SUBJECT_NAMES = SUBJECTS.map((s) => s.name)
export const subjectById = (id) => SUBJECTS.find((s) => s.id === id)
export const TOTAL_CHAPTERS = SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0)

export const RULES = [
  { id: 'r1', text: 'পড়ার সময় ফোন অন্য রুমে বা Airplane Mode-এ রাখবো।' },
  { id: 'r2', text: 'প্রতিদিন অন্তত ৬ ঘণ্টা Deep Focus স্টাডি সম্পন্ন করবো।' },
  { id: 'r3', text: 'সোশ্যাল মিডিয়া/রিলস/শর্টস দিনে সর্বোচ্চ ২০ মিনিটের বেশি নয়।' },
  { id: 'r4', text: 'প্রতিটি ক্লাসের পর সেই দিনের নোট রিভিশন দিয়ে তারপর ঘুমাবো।' },
  { id: 'r5', text: 'অন্তত ২৫টি MCQ অথবা ১০টি সৃজনশীল/ম্যাথ প্রতিদিন সলভ করবো।' },
]

export const ROUTINE = [
  { title: 'সকাল 06:00–07:00: দাগানো মূল বই 2–3 পৃষ্ঠা + 10টি MCQ', subject: 'জীববিজ্ঞান ১ম পত্র', minutes: 60 },
  { title: 'সকাল 07:00–07:30: গদ্য/পদ্য 1/3 অংশ বা ব্যাকরণ + 10টি MCQ', subject: 'বাংলা', minutes: 30 },
  { title: 'সন্ধ্যা 06:00–07:15: বেসিক + সূত্র (45 মি.) + 1টি CQ ও 3–4টি অ্যাডমিশন ম্যাথ', subject: 'পদার্থবিজ্ঞান ১ম পত্র', minutes: 75 },
  { title: 'রাত 07:30–08:45: 4–5টি বোর্ড ম্যাথ + শর্টকাট ট্রিক ও 10টি MCQ', subject: 'উচ্চতর গণিত ১ম পত্র', minutes: 75 },
  { title: 'রাত 09:15–10:30: বিক্রিয়া/কনসেপ্ট + 15টি MCQ প্র্যাকটিস', subject: 'রসায়ন ১ম পত্র', minutes: 75 },
  { title: 'রাত 10:30–11:00: Passage/Vocab + Grammar ও 10টি প্র্যাকটিস', subject: 'ইংরেজি', minutes: 30 },
  { title: 'রাত 11:15–11:45: 1টি ছোট টপিক (HTML/C/সংখ্যা পদ্ধতি) + 5টি প্র্যাকটিস', subject: 'তথ্য ও যোগাযোগ প্রযুক্তি', minutes: 30 },
  { title: 'রাত 11:45–12:00: ডেইলি ক্লোজিং — ভুল নোট ও পরের দিনের টার্গেট', subject: 'রিভিশন ও পরিকল্পনা', minutes: 15 },
]

export const ROUTINE_TITLES = new Set(ROUTINE.map((r) => r.title))

export const SEED_TASKS = [
  { title: 'ভেক্টর ও ডট/ক্রস গুণফল ২৫টি MCQ', subject: 'পদার্থবিজ্ঞান ১ম পত্র', minutes: 45 },
  { title: 'অন্তরীকরণ (Differentiation) সূত্র রিভিশন ও ১৫টি ম্যাথ', subject: 'উচ্চতর গণিত ১ম পত্র', minutes: 60 },
  { title: 'গুণগত রসায়ন: কোয়ান্টাম সংখ্যা প্র্যাকটিস', subject: 'রসায়ন ১ম পত্র', minutes: 45 },
  { title: 'ICT: সংখ্যা পদ্ধতি (Binary ↔ Hex) রূপান্তর', subject: 'তথ্য ও যোগাযোগ প্রযুক্তি', minutes: 30 },
]
