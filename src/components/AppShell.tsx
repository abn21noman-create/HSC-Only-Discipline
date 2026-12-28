"use client";

import React, { useState } from "react";
import Link from "next/link";
import { dict, type Lang } from "@/lib/i18n";

interface AppShellProps {
  lang: Lang;
  onToggleLang: () => void;
  activeNav?: "dashboard" | "routine" | "subjects" | "live";
  children: React.ReactNode;
}

const navItems = [
  { key: "dashboard", icon: "grid", href: "/" },
  { key: "routine", icon: "calendar", href: "/routine" },
  { key: "subjects", icon: "book", href: "/subjects" },
  { key: "live", icon: "radio", href: "/live" },
] as const;

function NavIcon({ name, className = "w-5 h-5" }: { name: string; className?: string }) {
  switch (name) {
    case "grid":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "calendar":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "book":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      );
    case "radio":
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2" />
          <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
        </svg>
      );
  }
}

export function AppShell({
  lang,
  onToggleLang,
  activeNav = "dashboard",
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = dict[lang];
  const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === "true";

  return (
    <div id="top" className="min-h-screen flex bg-[#f4f7fb]">
      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-ink-950/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar (desktop fixed, mobile slide-in) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-ink-100 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${
          mobileOpen ? "translate-x-0 shadow-pop" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 flex items-center gap-3 border-b border-ink-100/80">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-indigo-700 text-white flex items-center justify-center font-extrabold text-xs shadow-md shadow-brand-600/25 ring-2 ring-brand-100">
            H28
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-ink-950 truncate">{t.brand}</p>
            <p className="text-[11px] text-ink-500 truncate">{t.brandSub}</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeNav === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/20"
                    : "text-ink-600 hover:bg-brand-50/60 hover:text-brand-700"
                }`}
              >
                <NavIcon
                  name={item.icon}
                  className={`w-[18px] h-[18px] shrink-0 transition-transform ${
                    isActive ? "text-white scale-105" : "text-ink-400"
                  }`}
                />
                <span className="truncate">{t.nav[item.key]}</span>
                {item.key === "live" && (
                  <span
                    className={`ml-auto inline-flex h-2 w-2 rounded-full ${
                      isActive ? "bg-emerald-300 animate-pulse" : "bg-emerald-500"
                    }`}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-ink-100">
          <div className="rounded-xl bg-gradient-to-br from-brand-50 to-white border border-brand-100 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-800">
              <span className="w-2 h-2 rounded-full bg-brand-600" />
              {t.topbar.batch}
            </div>
            <p className="mt-1 text-[11px] text-ink-600 leading-relaxed">
              {t.hero.daysLeftSub}
            </p>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-14 sm:h-16 bg-white/90 backdrop-blur-md border-b border-ink-100 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-ink-600 hover:bg-ink-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0" />
              {t.topbar.batch}
            </span>
            {isDevMode && (
              <span className="hidden md:inline-flex items-center rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium">
                {t.topbar.devBadge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-ink-200 bg-white text-xs font-semibold text-ink-700 hover:border-brand-300 hover:text-brand-700 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              {t.topbar.toggle}
            </button>
            <div className="w-8 h-8 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center shadow-sm shrink-0">
              S
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="hidden lg:block px-6 py-5 border-t border-ink-100 text-center text-xs text-ink-400">
          {t.footer}
        </footer>
      </div>

      {/* Floating Mobile Glass Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-3 inset-x-3 z-30 lg:hidden glass-card border border-white/80 rounded-2xl px-2 py-1.5 flex items-center justify-around shadow-[0_12px_32px_-8px_rgba(20,40,87,0.22)]"
      >
        {navItems.map((item) => {
          const isActive = activeNav === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[68px] transition-all duration-200 ${
                isActive
                  ? "text-white bg-gradient-to-br from-brand-600 to-indigo-600 shadow-sm"
                  : "text-ink-500 hover:text-brand-700"
              }`}
            >
              <NavIcon name={item.icon} className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-semibold truncate max-w-[72px]">
                {t.nav[item.key]}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
