"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/lobby", label: "Play KEYO" },
  { href: "/tools", label: "Agri-Tools" },
  { href: "/partners", label: "Partner Bidding" },
  { href: "/impact", label: "Community Impact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="bg-emerald-950 text-emerald-50 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>KEYO</strong> — Built in Kenya for Africa &amp; the Global Agribusiness Value Chain.
          </span>
          <span className="text-amber-300 font-semibold">
            10% of revenue funds Rural &amp; Smallholder Livelihoods
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-900 text-amber-400 flex items-center justify-center font-black text-lg">
            K
          </div>
          <div>
            <div className="font-extrabold text-lg text-emerald-950 leading-none">KEYO</div>
            <div className="text-[11px] font-medium text-slate-500">Agribusiness Wealth &amp; Game</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                  active ? "bg-emerald-900 text-white" : "text-slate-700 hover:bg-slate-100"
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
            className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Sign In
          </Link>
          <Link
            href="/lobby"
            className="hidden sm:inline-flex px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-emerald-950 font-bold text-sm transition"
          >
            Play Now
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 rounded-lg text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            Sign In (Magic Link)
          </Link>
        </div>
      )}
    </header>
  );
}
