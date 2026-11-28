"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/game/data";

export default function ImpactPage() {
  const [slotsSold, setSlotsSold] = useState(6);
  const [sharePct, setSharePct] = useState(10);
  const annualFund = Math.round(slotsSold * 1500000 * (sharePct / 100));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase">
            Built in Kenya &bull; Open to Africa &amp; the World
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">KEYO Community Livelihoods Fund</h1>
          <p className="text-sm text-slate-700 leading-relaxed">
            <strong>KEYO</strong> stands for <strong>Harvest</strong>. A transparent percentage of all platform and corporate partner-slot revenue flows directly into the <strong>Keyo Community Livelihoods Fund</strong>—financing smallholder solar drip irrigation, youth aquaculture cages, and free agribusiness financial literacy workshops.
          </p>
        </div>

        <div className="lg:col-span-5 bg-emerald-950 text-white rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-extrabold text-amber-300">Impact Revenue Simulator</h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1"><span>Partner Slots Sold</span><strong>{slotsSold} Slots</strong></div>
              <input type="range" min={1} max={20} value={slotsSold} onChange={(e) => setSlotsSold(Number(e.target.value))} className="w-full accent-amber-400" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Community Revenue Share</span><strong>{sharePct}%</strong></div>
              <input type="range" min={5} max={25} value={sharePct} onChange={(e) => setSharePct(Number(e.target.value))} className="w-full accent-amber-400" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-emerald-200">Annual Fund</div>
              <div className="text-lg font-black text-amber-300">{formatMoney(annualFund)}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-emerald-200">Solar Drip Kits</div>
              <div className="text-lg font-black">{Math.max(1, Math.floor(annualFund / 50000))} Farms</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
