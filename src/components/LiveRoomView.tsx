"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import type { Lang } from "@/lib/i18n";

export function LiveRoomView() {
  const [lang, setLang] = useState<Lang>("bn");
  const [roomCode, setRoomCode] = useState("");
  const [roomTitle, setRoomTitle] = useState("");
  const [activeRoom, setActiveRoom] = useState<{ code: string; title: string } | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const generated = `SCI-${Math.floor(1000 + Math.random() * 9000)}`;
    setActiveRoom({
      code: generated,
      title: roomTitle.trim() || (lang === "bn" ? "বিজ্ঞান লাইভ পরীক্ষা" : "Science Live Exam"),
    });
    setRoomTitle("");
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCode.trim().toUpperCase();
    if (!code) return;
    setActiveRoom({
      code,
      title: lang === "bn" ? "লাইভ এক্সাম সেশন" : "Live Exam Session",
    });
    setRoomCode("");
  };

  return (
    <AppShell lang={lang} onToggleLang={() => setLang(lang === "bn" ? "en" : "bn")} activeNav="live">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink-950">
              {lang === "bn" ? "লাইভ এক্সাম রুম" : "Live Exam Room"}
            </h1>
            <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
              {lang === "bn"
                ? "একই কোড দিয়ে একাধিক শিক্ষার্থী একসাথে রিয়েলটাইম পরীক্ষা দিতে পারবে।"
                : "Multiple students can join with the same code for realtime synchronized exams."}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Supabase Realtime Ready
          </span>
        </div>

        {activeRoom ? (
          <div className="rounded-2xl bg-white border border-ink-100 p-6 shadow-card space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-ink-100">
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wider">
                  {lang === "bn" ? "ওয়েটিং রুম" : "Waiting Room"}
                </p>
                <h2 className="text-xl font-bold text-ink-950 mt-0.5">{activeRoom.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-brand-50 border border-brand-200 px-4 py-2 text-sm font-extrabold tracking-widest text-brand-800">
                  {activeRoom.code}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveRoom(null)}
                  className="rounded-xl border border-ink-200 px-3.5 py-2 text-xs font-semibold text-ink-600 hover:bg-ink-50"
                >
                  {lang === "bn" ? "বের হন" : "Leave"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 rounded-xl bg-ink-50/70 border border-ink-100 p-5 text-center">
                <p className="text-sm font-semibold text-ink-800">
                  {lang === "bn"
                    ? "অংশগ্রহণকারীরা রুম কোড দিয়ে যুক্ত হচ্ছে…"
                    : "Waiting for participants to join with the room code…"}
                </p>
                <p className="text-xs text-ink-500 mt-1">
                  {lang === "bn"
                    ? "লগইন ও প্রশ্নব্যাংক যুক্ত হলে এখান থেকেই লাইভ পরীক্ষা শুরু হবে।"
                    : "Once authentication and your question sets are added, live exams start right here."}
                </p>
              </div>
              <div className="rounded-xl border border-ink-100 p-4 space-y-2">
                <p className="text-xs font-bold text-ink-700">
                  {lang === "bn" ? "সংযুক্ত শিক্ষার্থী (১)" : "Participants (1)"}
                </p>
                <div className="flex items-center gap-2.5 text-sm text-ink-900 font-medium">
                  <span className="w-7 h-7 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
                    Y
                  </span>
                  {lang === "bn" ? "আপনি (হোস্ট)" : "You (Host)"}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Create room */}
            <form onSubmit={handleCreate} className="rounded-2xl bg-white border border-ink-100 p-6 shadow-card space-y-4">
              <h2 className="text-lg font-bold text-ink-950">
                {lang === "bn" ? "নতুন লাইভ রুম তৈরি করুন" : "Create a New Live Room"}
              </h2>
              <p className="text-xs text-ink-500 leading-relaxed">
                {lang === "bn"
                  ? "রুম তৈরি করে কোডটি বন্ধুদের সাথে শেয়ার করুন।"
                  : "Generate a room code and share it with your classmates."}
              </p>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder={lang === "bn" ? "পরীক্ষার নাম (যেমন: পদার্থবিজ্ঞান মডেল টেস্ট)" : "Exam title (e.g., Physics Model Test)"}
                className="w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-brand-600 text-white py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                {lang === "bn" ? "রুম তৈরি করুন" : "Create Room"}
              </button>
            </form>

            {/* Join room */}
            <form onSubmit={handleJoin} className="rounded-2xl bg-white border border-ink-100 p-6 shadow-card space-y-4">
              <h2 className="text-lg font-bold text-ink-950">
                {lang === "bn" ? "কোড দিয়ে রুমে যোগ দিন" : "Join with Room Code"}
              </h2>
              <p className="text-xs text-ink-500 leading-relaxed">
                {lang === "bn"
                  ? "আপনার বন্ধুর শেয়ার করা রুম কোডটি লিখুন।"
                  : "Enter the room code shared by the exam host."}
              </p>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder={lang === "bn" ? "যেমন: SCI-2028" : "e.g., SCI-2028"}
                className="w-full rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-ink-950 text-white py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
              >
                {lang === "bn" ? "রুমে প্রবেশ করুন" : "Join Room"}
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
