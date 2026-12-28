"use client";

import React, { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import type { Lang } from "@/lib/i18n";
import { getSupabaseClient } from "@/lib/supabase/client";

type RoomStatus = "waiting" | "running" | "finished";

interface Participant {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: string;
}

interface ActiveRoom {
  code: string;
  title: string;
  subjectCode: string;
  durationMins: number;
  isHost: boolean;
}

const SUBJECT_OPTIONS = [
  { code: "136", bn: "পদার্থবিজ্ঞান", en: "Physics" },
  { code: "137", bn: "রসায়ন", en: "Chemistry" },
  { code: "126", bn: "উচ্চতর গণিত", en: "Higher Math" },
  { code: "138", bn: "জীববিজ্ঞান", en: "Biology" },
  { code: "127", bn: "আইসিটি", en: "ICT" },
  { code: "101", bn: "বাংলা", en: "Bangla" },
  { code: "107", bn: "ইংরেজি", en: "English" },
];

export function LiveRoomView() {
  const [lang, setLang] = useState<Lang>("bn");
  const [displayName, setDisplayName] = useState("");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [roomTitle, setRoomTitle] = useState("");
  const [subjectCode, setSubjectCode] = useState("136");
  const [durationMins, setDurationMins] = useState(25);

  const [activeRoom, setActiveRoom] = useState<ActiveRoom | null>(null);
  const [status, setStatus] = useState<RoomStatus>("waiting");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [connState, setConnState] = useState<"idle" | "connecting" | "live">("idle");
  const [copied, setCopied] = useState(false);

  const myIdRef = useRef<string>("");
  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof getSupabaseClient>>["channel"]> | null>(null);

  useEffect(() => {
    try {
      const savedName = localStorage.getItem("hsc28_display_name");
      if (savedName) setDisplayName(savedName);
      let pid = localStorage.getItem("hsc28_peer_id");
      if (!pid) {
        pid = `u-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem("hsc28_peer_id", pid);
      }
      myIdRef.current = pid;
    } catch {
      myIdRef.current = `u-${Math.random().toString(36).slice(2, 10)}`;
    }
  }, []);

  // Sync room via Supabase Realtime Presence + Broadcast
  useEffect(() => {
    if (!activeRoom) return;
    const supabase = getSupabaseClient();
    const myName = displayName.trim() || (lang === "bn" ? "শিক্ষার্থী" : "Student");

    setParticipants([
      {
        id: myIdRef.current || "me",
        name: myName,
        isHost: activeRoom.isHost,
        joinedAt: new Date().toISOString(),
      },
    ]);

    if (!supabase) {
      setConnState("idle");
      return;
    }

    setConnState("connecting");
    const channel = supabase.channel(`live-room:${activeRoom.code}`, {
      config: {
        presence: { key: myIdRef.current || "me" },
        broadcast: { self: false },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<Participant>();
        const list: Participant[] = [];
        Object.values(state).forEach((entries) => {
          if (entries && entries[0]) list.push(entries[0]);
        });
        list.sort((a, b) => (a.isHost === b.isHost ? a.name.localeCompare(b.name) : a.isHost ? -1 : 1));
        if (list.length > 0) setParticipants(list);
      })
      .on("broadcast", { event: "room_state" }, (msg) => {
        const payload = msg.payload as {
          status?: RoomStatus;
          secondsLeft?: number;
          title?: string;
        };
        if (payload.status) setStatus(payload.status);
        if (typeof payload.secondsLeft === "number") setSecondsLeft(payload.secondsLeft);
        if (payload.title) {
          setActiveRoom((prev) => (prev ? { ...prev, title: payload.title! } : prev));
        }
      })
      .subscribe(async (subStatus) => {
        if (subStatus === "SUBSCRIBED") {
          setConnState("live");
          await channel.track({
            id: myIdRef.current || "me",
            name: myName,
            isHost: activeRoom.isHost,
            joinedAt: new Date().toISOString(),
          });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
      setConnState("idle");
    };
  }, [activeRoom?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown tick when running
  useEffect(() => {
    if (!activeRoom || status !== "running") return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setStatus("finished");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeRoom, status]);

  const broadcastState = (nextStatus: RoomStatus, nextSeconds: number) => {
    setStatus(nextStatus);
    setSecondsLeft(nextSeconds);
    channelRef.current?.send({
      type: "broadcast",
      event: "room_state",
      payload: {
        status: nextStatus,
        secondsLeft: nextSeconds,
        title: activeRoom?.title,
      },
    });
  };

  const persistName = (name: string) => {
    setDisplayName(name);
    try {
      localStorage.setItem("hsc28_display_name", name);
    } catch {
      // ignore
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const generated = `SCI-${Math.floor(1000 + Math.random() * 9000)}`;
    setStatus("waiting");
    setSecondsLeft(durationMins * 60);
    setActiveRoom({
      code: generated,
      title: roomTitle.trim() || (lang === "bn" ? "বিজ্ঞান লাইভ পরীক্ষা" : "Science Live Exam"),
      subjectCode,
      durationMins,
      isHost: true,
    });
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!code) return;
    setStatus("waiting");
    setSecondsLeft(25 * 60);
    setActiveRoom({
      code,
      title: lang === "bn" ? "লাইভ এক্সাম সেশন" : "Live Exam Session",
      subjectCode: "136",
      durationMins: 25,
      isHost: false,
    });
  };

  const handleCopyCode = async () => {
    if (!activeRoom) return;
    try {
      await navigator.clipboard.writeText(activeRoom.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const totalSecs = (activeRoom?.durationMins ?? 25) * 60;
  const pct = totalSecs > 0 ? Math.round(((totalSecs - secondsLeft) / totalSecs) * 100) : 0;

  return (
    <AppShell lang={lang} onToggleLang={() => setLang(lang === "bn" ? "en" : "bn")} activeNav="live">
      <div className="space-y-6 animate-fade-up">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink-950">
              {lang === "bn" ? "লাইভ এক্সাম রুম" : "Live Exam Room"}
            </h1>
            <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
              {lang === "bn"
                ? "একই কোড দিয়ে একাধিক ফোন/ল্যাপটপ থেকে একসাথে রিয়েলটাইম পরীক্ষা।"
                : "Join from multiple phones or laptops with one code for realtime sync."}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-2 self-start rounded-full px-3 py-1 text-xs font-semibold border ${
              connState === "live"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : connState === "connecting"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-brand-50 text-brand-700 border-brand-200"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connState === "live"
                  ? "bg-emerald-500 animate-pulse"
                  : connState === "connecting"
                  ? "bg-amber-500 animate-pulse"
                  : "bg-brand-500"
              }`}
            />
            {connState === "live"
              ? lang === "bn" ? "রিয়েলটাইম লাইভ" : "Realtime Live"
              : connState === "connecting"
              ? lang === "bn" ? "যুক্ত হচ্ছে…" : "Connecting…"
              : "Supabase Realtime Ready"}
          </span>
        </div>

        {activeRoom ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Main Room Stage */}
            <div className="lg:col-span-2 rounded-3xl glass-card border border-white/80 p-5 sm:p-7 shadow-pop space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-ink-100">
                <div>
                  <span className="inline-flex items-center rounded-full bg-brand-50 text-brand-700 px-2.5 py-0.5 text-[11px] font-semibold">
                    {status === "waiting"
                      ? lang === "bn" ? "ওয়েটিং রুম" : "Waiting Room"
                      : status === "running"
                      ? lang === "bn" ? "পরীক্ষা চলছে" : "Exam Running"
                      : lang === "bn" ? "সম্পন্ন" : "Finished"}
                  </span>
                  <h2 className="text-xl font-bold text-ink-950 mt-1">{activeRoom.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-sm font-extrabold tracking-widest text-brand-800 hover:bg-brand-100 transition-colors"
                  >
                    {copied ? (lang === "bn" ? "কপি হয়েছে!" : "Copied!") : activeRoom.code}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoom(null)}
                    className="rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink-600 hover:bg-ink-50"
                  >
                    {lang === "bn" ? "বের হন" : "Leave"}
                  </button>
                </div>
              </div>

              {/* Synchronized Timer Display */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0f2557] via-brand-700 to-indigo-600 text-white p-6 sm:p-8 text-center space-y-4">
                <p className="text-xs uppercase tracking-widest text-brand-100 font-semibold">
                  {status === "waiting"
                    ? lang === "bn" ? "শুরু হওয়ার অপেক্ষায়" : "Ready to Start"
                    : status === "running"
                    ? lang === "bn" ? "বাকি সময়" : "Time Remaining"
                    : lang === "bn" ? "সময় শেষ!" : "Time's Up!"}
                </p>
                <div className="text-5xl sm:text-6xl font-extrabold tabular-nums tracking-tight">
                  {mins}:{secs}
                </div>
                <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {activeRoom.isHost && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    {status !== "running" ? (
                      <button
                        type="button"
                        onClick={() =>
                          broadcastState("running", status === "finished" ? totalSecs : secondsLeft)
                        }
                        className="rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2.5 text-sm font-bold shadow-md transition-colors"
                      >
                        {lang === "bn" ? "পরীক্ষা শুরু করুন" : "Start Live Exam"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => broadcastState("waiting", secondsLeft)}
                        className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 text-sm font-bold transition-colors"
                      >
                        {lang === "bn" ? "বিরতি" : "Pause"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => broadcastState("finished", 0)}
                      className="rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
                    >
                      {lang === "bn" ? "শেষ করুন" : "End Exam"}
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs text-ink-500 text-center leading-relaxed">
                {lang === "bn"
                  ? "টিপ: রুম কোডটি কপি করে বন্ধুকে পাঠান — দুজনেই একসাথে রিয়েলটাইমে টাইমার ও অংশগ্রহণকারীদের তালিকা দেখতে পাবেন।"
                  : "Tip: Copy the room code and share it — everyone sees the synchronized timer and live participant list in real time."}
              </p>
            </div>

            {/* Live Participants Sidebar */}
            <div className="rounded-3xl glass-card border border-white/80 p-5 sm:p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink-950">
                  {lang === "bn" ? "সংযুক্ত শিক্ষার্থী" : "Live Participants"}
                </h3>
                <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-xs font-bold">
                  {participants.length}
                </span>
              </div>
              <ul className="space-y-2.5">
                {participants.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-3 rounded-xl bg-white border border-ink-100 p-3 shadow-sm"
                  >
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {p.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-950 truncate">{p.name}</p>
                      <p className="text-[11px] text-emerald-600 font-medium">
                        {p.isHost
                          ? lang === "bn" ? "হোস্ট · অনলাইন" : "Host · Online"
                          : lang === "bn" ? "অনলাইন" : "Online"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Display Name Bar */}
            <div className="rounded-2xl glass-card border border-white/80 p-4 sm:p-5 shadow-card flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-xs font-bold text-ink-700 shrink-0">
                {lang === "bn" ? "আপনার নাম:" : "Your Name:"}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => persistName(e.target.value)}
                placeholder={lang === "bn" ? "যেমন: রাফি / তানিয়া" : "e.g., Rafi / Tania"}
                className="flex-1 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Create room */}
              <form
                onSubmit={handleCreate}
                className="rounded-3xl glass-card border border-white/80 p-6 shadow-card space-y-4 hover:shadow-pop transition-shadow"
              >
                <h2 className="text-lg font-bold text-ink-950">
                  {lang === "bn" ? "নতুন লাইভ রুম তৈরি করুন" : "Create a New Live Room"}
                </h2>
                <p className="text-xs text-ink-500 leading-relaxed">
                  {lang === "bn"
                    ? "বিষয় ও সময় বেছে নিয়ে রুম তৈরি করুন, তারপর কোড শেয়ার করুন।"
                    : "Pick a subject and duration to generate a live room code."}
                </p>
                <input
                  type="text"
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder={lang === "bn" ? "পরীক্ষার নাম (যেমন: পদার্থবিজ্ঞান মডেল টেস্ট)" : "Exam title (e.g., Physics Model Test)"}
                  className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {lang === "bn" ? s.bn : s.en}
                      </option>
                    ))}
                  </select>
                  <select
                    value={durationMins}
                    onChange={(e) => setDurationMins(Number(e.target.value))}
                    className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                  >
                    <option value={15}>15 min</option>
                    <option value={25}>25 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white py-2.5 text-sm font-semibold shadow-md shadow-brand-600/20 hover:opacity-95 transition-opacity"
                >
                  {lang === "bn" ? "রুম তৈরি করুন" : "Create Room"}
                </button>
              </form>

              {/* Join room */}
              <form
                onSubmit={handleJoin}
                className="rounded-3xl glass-card border border-white/80 p-6 shadow-card space-y-4 hover:shadow-pop transition-shadow flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-ink-950">
                    {lang === "bn" ? "কোড দিয়ে রুমে যোগ দিন" : "Join with Room Code"}
                  </h2>
                  <p className="text-xs text-ink-500 leading-relaxed">
                    {lang === "bn"
                      ? "আপনার বন্ধুর শেয়ার করা রুম কোডটি লিখুন এবং সাথে সাথে যুক্ত হন।"
                      : "Enter the room code shared by the host to join instantly."}
                  </p>
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                    placeholder={lang === "bn" ? "যেমন: SCI-4821" : "e.g., SCI-4821"}
                    className="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm font-bold uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-ink-950 text-white py-2.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
                >
                  {lang === "bn" ? "রুমে প্রবেশ করুন" : "Join Room"}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
