"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import type { Lang } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Subject } from "@/lib/supabase/types";

interface ChapterRow {
  id: string;
  subject_id: string;
  name_bn: string;
  name_en: string;
  paper: number | null;
  sort_order: number | null;
}

const FALLBACK_SUBJECTS: Subject[] = [
  { id: "11111111-1111-4111-8111-000000000004", name_bn: "পদার্থবিজ্ঞান", name_en: "Physics", subject_code: "136", subject_kind: "group", paper_count: 2 },
  { id: "11111111-1111-4111-8111-000000000005", name_bn: "রসায়ন", name_en: "Chemistry", subject_code: "137", subject_kind: "group", paper_count: 2 },
  { id: "11111111-1111-4111-8111-000000000006", name_bn: "উচ্চতর গণিত", name_en: "Higher Mathematics", subject_code: "126", subject_kind: "group", paper_count: 2 },
  { id: "11111111-1111-4111-8111-000000000007", name_bn: "জীববিজ্ঞান", name_en: "Biology", subject_code: "138", subject_kind: "group", paper_count: 2 },
  { id: "11111111-1111-4111-8111-000000000003", name_bn: "তথ্য ও যোগাযোগ প্রযুক্তি", name_en: "ICT", subject_code: "127", subject_kind: "compulsory", paper_count: 1 },
  { id: "11111111-1111-4111-8111-000000000001", name_bn: "বাংলা", name_en: "Bangla", subject_code: "101", subject_kind: "compulsory", paper_count: 2 },
  { id: "11111111-1111-4111-8111-000000000002", name_bn: "ইংরেজি", name_en: "English", subject_code: "107", subject_kind: "compulsory", paper_count: 2 },
];

export function SubjectsView() {
  const [lang, setLang] = useState<Lang>("bn");
  const [subjects, setSubjects] = useState<Subject[]>(FALLBACK_SUBJECTS);
  const [chapters, setChapters] = useState<ChapterRow[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>(FALLBACK_SUBJECTS[0].id);
  const [paperFilter, setPaperFilter] = useState<number>(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      const [{ data: subjData }, { data: chapData }] = await Promise.all([
        supabase
          .from("subjects")
          .select("id, name_bn, name_en, subject_code, subject_kind, paper_count")
          .order("subject_kind", { ascending: false }),
        supabase
          .from("chapters")
          .select("id, subject_id, name_bn, name_en, paper, sort_order")
          .order("paper", { ascending: true })
          .order("sort_order", { ascending: true }),
      ]);

      if (!cancelled) {
        if (subjData && subjData.length > 0) {
          setSubjects(subjData);
          setSelectedSubject(subjData[0].id);
        }
        if (chapData) setChapters(chapData);
        setLoading(false);
      }
    })().catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredChapters = chapters.filter((ch) => {
    if (ch.subject_id !== selectedSubject) return false;
    if (paperFilter !== 0 && ch.paper !== paperFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        ch.name_bn.toLowerCase().includes(q) ||
        ch.name_en.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeSubjectObj = subjects.find((s) => s.id === selectedSubject);

  return (
    <AppShell lang={lang} onToggleLang={() => setLang(lang === "bn" ? "en" : "bn")} activeNav="subjects">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink-950">
            {lang === "bn" ? "বিষয় ও অধ্যায় ব্রাউজার" : "Subjects & Chapters Browser"}
          </h1>
          <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
            {lang === "bn"
              ? "HSC 2028 বিজ্ঞান বিভাগের পূর্ণ সিলেবাস ও ৭২টি অধ্যায়।"
              : "Full NCTB syllabus for HSC 2028 Science (7 subjects, 72 chapters)."}
          </p>
        </div>

        {/* Subject pills (scroll on mobile) */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {subjects.map((s) => {
            const active = s.id === selectedSubject;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedSubject(s.id);
                  setPaperFilter(0);
                }}
                className={`shrink-0 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                    : "bg-white text-ink-700 border-ink-200 hover:border-brand-300"
                }`}
              >
                {lang === "bn" ? s.name_bn : s.name_en} ({s.subject_code})
              </button>
            );
          })}
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "bn" ? "অধ্যায় খুঁজুন…" : "Search chapters…"}
            className="flex-1 rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
          />
          <div className="flex gap-2">
            {[0, 1, 2].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPaperFilter(p)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  paperFilter === p
                    ? "bg-ink-950 text-white border-ink-950"
                    : "bg-white text-ink-600 border-ink-200 hover:border-brand-300"
                }`}
              >
                {p === 0
                  ? lang === "bn" ? "সব পত্র" : "All"
                  : lang === "bn" ? `${p}ম/য় পত্র` : `Paper ${p}`}
              </button>
            ))}
          </div>
        </div>

        {/* Chapters grid */}
        <div className="rounded-2xl bg-white border border-ink-100 p-4 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-ink-950">
              {activeSubjectObj
                ? lang === "bn"
                  ? activeSubjectObj.name_bn
                  : activeSubjectObj.name_en
                : ""}
            </h2>
            <span className="text-xs font-semibold text-ink-500">
              {filteredChapters.length} {lang === "bn" ? "টি অধ্যায়" : "chapters"}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-20 rounded-xl bg-ink-100 animate-pulse" />
              ))}
            </div>
          ) : filteredChapters.length === 0 ? (
            <p className="text-sm text-ink-400 text-center py-8">
              {lang === "bn"
                ? "কোনো অধ্যায় পাওয়া যায়নি।"
                : "No chapters found matching your filter."}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredChapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="rounded-xl border border-ink-100 bg-ink-50/40 p-4 hover:border-brand-200 hover:bg-brand-50/30 transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-ink-500 mb-1.5">
                    <span>#{idx + 1}</span>
                    <span className="rounded-md bg-white border border-ink-200 px-2 py-0.5 text-brand-700">
                      {lang === "bn" ? `পত্র ${ch.paper ?? 1}` : `Paper ${ch.paper ?? 1}`}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-ink-950 leading-snug">
                    {lang === "bn" ? ch.name_bn : ch.name_en}
                  </p>
                  <p className="text-xs text-ink-500 mt-0.5">
                    {lang === "bn" ? ch.name_en : ch.name_bn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
