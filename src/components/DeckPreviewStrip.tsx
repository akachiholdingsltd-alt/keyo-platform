"use client";

import { useState } from "react";
import Link from "next/link";
import { AFRICAN_COUNTRIES, REALISM_CRISES } from "@/lib/game/africa_trade";
import { BIG_DEALS, DOODADS, MARKET_CARDS, SMALL_DEALS, formatMoney } from "@/lib/game/data";

export default function DeckPreviewStrip() {
  const [seed, setSeed] = useState(0);

  const small = SMALL_DEALS[seed % SMALL_DEALS.length];
  const big = BIG_DEALS[seed % BIG_DEALS.length];
  const market = MARKET_CARDS[seed % MARKET_CARDS.length];
  const crisis = REALISM_CRISES[seed % REALISM_CRISES.length];
  const doodad = DOODADS[seed % DOODADS.length];
  const sampleCountry = AFRICAN_COUNTRIES[(seed * 7) % AFRICAN_COUNTRIES.length];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c2592c]">
            Peek Inside the 90-Card Deck
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-[#052017] mt-1">
            Real Deals, Market Booms, Field Crises &amp; Laugh-Out-Loud Doodads
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Just like Monopoly and CASHFLOW, every turn flips a surprise card—giving every player—from curious beginners to seasoned agribusiness pros—a fun, hands-on feel for real African value-chain decisions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="px-5 py-2.5 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-extrabold text-sm shadow-md transition self-start sm:self-auto"
        >
          🎲 Shuffle &amp; Draw 5 Sample Cards
        </button>
      </div>

      {/* 5 Tactile Playing Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Small Deal */}
        <div className="rounded-2xl bg-white border-2 border-emerald-700 shadow-lg overflow-hidden flex flex-col justify-between transition transform hover:-translate-y-1.5 lg:-rotate-1 hover:rotate-0">
          <div>
            <div className="bg-emerald-800 text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest">Small Deal</span>
              <span className="text-base">🌱</span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="font-black text-sm text-[#052017] leading-snug">{small.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{small.desc}</p>
            </div>
          </div>
          <div className="px-4 py-3 bg-emerald-50 border-t border-emerald-100 text-[11px] space-y-1">
            <div className="flex justify-between"><span>Down Payment:</span><strong>{formatMoney(small.down)}</strong></div>
            <div className="flex justify-between text-emerald-900 font-extrabold"><span>Cash Flow:</span><span>+{formatMoney(small.cashflow)}/mo</span></div>
          </div>
        </div>

        {/* Card 2: Big Deal */}
        <div className="rounded-2xl bg-white border-2 border-[#d4a23a] shadow-lg overflow-hidden flex flex-col justify-between transition transform hover:-translate-y-1.5 lg:rotate-1 hover:rotate-0">
          <div>
            <div className="bg-gradient-to-r from-[#d4a23a] to-[#b45309] text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest">Big Deal</span>
              <span className="text-base">🚜</span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="font-black text-sm text-[#052017] leading-snug">{big.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{big.desc}</p>
            </div>
          </div>
          <div className="px-4 py-3 bg-amber-50 border-t border-amber-200 text-[11px] space-y-1">
            <div className="flex justify-between"><span>Down Payment:</span><strong>{formatMoney(big.down)}</strong></div>
            <div className="flex justify-between text-[#b45309] font-extrabold"><span>Cash Flow:</span><span>+{formatMoney(big.cashflow)}/mo</span></div>
          </div>
        </div>

        {/* Card 3: Market Card */}
        <div className="rounded-2xl bg-white border-2 border-sky-700 shadow-lg overflow-hidden flex flex-col justify-between transition transform hover:-translate-y-1.5 lg:-rotate-1 hover:rotate-0">
          <div>
            <div className="bg-sky-700 text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest">Market Event</span>
              <span className="text-base">🌍</span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="font-black text-sm text-[#052017] leading-snug">{market.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{market.desc}</p>
            </div>
          </div>
          <div className="px-4 py-3 bg-sky-50 border-t border-sky-100 text-[11px] font-bold text-sky-900">
            {market.type === "sell_boost"
              ? `Buyer Offer: ${market.multiplier}x Asset Value`
              : market.type === "dividend"
              ? `Bonus Payout: +${formatMoney(market.amount || 0)}`
              : `Shock Cost: -${formatMoney(market.amount || 0)}`}
          </div>
        </div>

        {/* Card 4: Real-World Field Crisis */}
        <div className="rounded-2xl bg-white border-2 border-[#c2592c] shadow-lg overflow-hidden flex flex-col justify-between transition transform hover:-translate-y-1.5 lg:rotate-1 hover:rotate-0">
          <div>
            <div className="bg-[#c2592c] text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest">Field Challenge</span>
              <span className="text-base">⚡</span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="font-black text-sm text-[#052017] leading-snug">{crisis.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{crisis.description(sampleCountry)}</p>
            </div>
          </div>
          <div className="px-4 py-3 bg-orange-50 border-t border-orange-200 text-[11px] font-bold text-[#c2592c]">
            2 Strategic Choices (Shields save up to 100%!)
          </div>
        </div>

        {/* Card 5: Doodad */}
        <div className="rounded-2xl bg-white border-2 border-rose-600 shadow-lg overflow-hidden flex flex-col justify-between transition transform hover:-translate-y-1.5 lg:-rotate-1 hover:rotate-0">
          <div>
            <div className="bg-rose-600 text-white px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest">Doodad Trap</span>
              <span className="text-base">😅</span>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="font-black text-sm text-[#052017] leading-snug">{doodad.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{doodad.desc}</p>
            </div>
          </div>
          <div className="px-4 py-3 bg-rose-50 border-t border-rose-100 text-[11px] font-extrabold text-rose-800">
            Oops! Pay {formatMoney(doodad.cost)}
          </div>
        </div>
      </div>

      <div className="text-center pt-2">
        <Link
          href="/lobby"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] hover:brightness-110 text-white font-black text-sm shadow-lg transition"
        >
          Deal the Cards &amp; Start Playing Free &rarr;
        </Link>
      </div>
    </section>
  );
}
