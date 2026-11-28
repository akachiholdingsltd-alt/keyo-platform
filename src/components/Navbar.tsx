"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { DEFAULT_PLATFORM_SETTINGS, type PlatformSettings } from "@/lib/game/data";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/lobby", label: "Play KEYO" },
  { href: "/tools", label: "Agri-Tools" },
  { href: "/partners", label: "Partner Bidding" },
  { href: "/impact", label: "Community Impact" },
  { href: "/admin", label: "Admin" },
];

export default function Navbar({ initialSettings, customPages = [] }: { initialSettings?: PlatformSettings; customPages?: { slug: string; title: string }[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const settings = initialSettings ?? DEFAULT_PLATFORM_SETTINGS;

  return (
    <header className="sticky top-0 z-40 bg-[#052017] text-white shadow-md">
      <div className="bg-[#03140e] text-emerald-100/90 text-xs py-1.5 px-4 border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>{settings.announcement_text}</span>
          <span className="text-[#f3d27a] font-semibold">
            {settings.community_impact_pct}% of revenue funds {settings.community_fund_name}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 py-2.5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          <img
            src="/keyo-logo.webp"
            alt="KEYO — The Agribusiness Wealth Game"
            className="w-12 h-12 rounded-xl object-cover border border-[#d4a23a]/50 shadow-sm group-hover:border-[#f3d27a] transition"
          />
          <div>
            <div className="font-black text-xl tracking-widest text-[#f3d27a] leading-none">
              {settings.site_title}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200/80 mt-0.5">
              The Agribusiness Wealth Game
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {[...NAV_ITEMS, ...customPages.map((cp) => ({ href: `/p/${cp.slug}`, label: cp.title }))].map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  active
                    ? "bg-[#d4a23a] text-[#052017] font-extrabold shadow-sm"
                    : "text-emerald-100 hover:bg-white/10 hover:text-[#f3d27a]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-[#d4a23a]/40 text-sm font-semibold text-[#f3d27a] hover:bg-white/10 transition"
          >
            Sign In
          </Link>
          <Link
            href="/lobby"
            className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-gradient-to-r from-[#d4a23a] to-[#c2592c] hover:brightness-110 text-white font-extrabold text-sm shadow transition"
          >
            Play Now
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden px-3 py-2 rounded-lg border border-[#d4a23a]/40 text-xs font-bold text-[#f3d27a]"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-amber-500/20 bg-[#052017] px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-semibold text-emerald-100 hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#f3d27a] hover:bg-white/10"
          >
            Sign In (Magic Link)
          </Link>
        </div>
      )}

      <div className="african-ribbon" />
    </header>
  );
}
