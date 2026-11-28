"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/game/data";

export default function ToolsPage() {
  const [currency, setCurrency] = useState<"KES" | "USD">("KES");
  const [product, setProduct] = useState<"standard" | "mech50" | "mech20" | "lpo">("standard");
  const [assetCost, setAssetCost] = useState(600000);
  const [months, setMonths] = useState(24);
  const [rate, setRate] = useState(14);

  const [grossRev, setGrossRev] = useState(180000);
  const [opex, setOpex] = useState(95000);
  const [spoilPct, setSpoilPct] = useState(12);
  const [debtSvc, setDebtSvc] = useState(22000);

  const [salary, setSalary] = useState(95000);
  const [passive, setPassive] = useState(35000);
  const [living, setLiving] = useState(68000);
  const [pDebt, setPDebt] = useState(22000);

  const depPct = product === "mech50" ? 0.5 : product === "mech20" ? 0.2 : product === "lpo" ? 0.4 : 0.1;
  const effRate = product === "mech50" ? 0 : rate;
  const effMonths = product === "lpo" ? Math.min(months, 6) : Math.max(1, months);
  const deposit = Math.round(assetCost * depPct);
  const principal = Math.max(0, assetCost - deposit);
  const monthlyPayment =
    effRate === 0
      ? principal / effMonths
      : (principal * (effRate / 100 / 12) * Math.pow(1 + effRate / 100 / 12, effMonths)) /
        (Math.pow(1 + effRate / 100 / 12, effMonths) - 1);

  const spoilCost = grossRev * (spoilPct / 100);
  const netFarmCf = grossRev - spoilCost - opex - debtSvc;

  const totExp = living + pDebt;
  const freedomRatio = totExp > 0 ? Math.min(100, Math.round((passive / totExp) * 100)) : 100;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Free Agribusiness Calculators</span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">Plan Real Deals Before You Invest</h1>
        </div>
        <button
          type="button"
          onClick={() => setCurrency((c) => (c === "KES" ? "USD" : "KES"))}
          className="px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold"
        >
          Currency: {currency}
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold">Keyo Bank Agri-Loan Calculator</h2>
          <select
            value={product}
            onChange={(e) => {
              const v = e.target.value as typeof product;
              setProduct(v);
              if (v === "mech50") setRate(0);
              else if (v === "mech20") setRate(13.5);
              else if (v === "lpo") { setRate(15); setMonths(6); }
              else setRate(14);
            }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="standard">Dairy / Horticulture / Cereal Loan (14% p.a.)</option>
            <option value="mech50">Keyo Bank Mechanization (50% Dep &rarr; 0% Int)</option>
            <option value="mech20">Keyo Bank Mechanization (20% Dep, 13.5% p.a.)</option>
            <option value="lpo">Keyo Bank LPO Financing (60%, 6 Mo)</option>
          </select>
          <input type="number" value={assetCost} onChange={(e) => setAssetCost(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={months} onChange={(e) => setMonths(Number(e.target.value))} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="rounded-xl bg-emerald-950 text-white p-4 text-xs space-y-1">
            <div className="flex justify-between"><span>Deposit:</span><strong>{formatMoney(deposit, currency)}</strong></div>
            <div className="flex justify-between"><span>Principal:</span><strong>{formatMoney(principal, currency)}</strong></div>
            <div className="flex justify-between text-amber-300 text-sm font-black pt-1 border-t border-white/15">
              <span>Monthly Payment:</span><span>{formatMoney(monthlyPayment, currency)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold">Agribusiness Cash Flow Evaluator</h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>Gross Sales<input type="number" value={grossRev} onChange={(e) => setGrossRev(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Inputs &amp; Labor<input type="number" value={opex} onChange={(e) => setOpex(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Spoilage %<input type="number" value={spoilPct} onChange={(e) => setSpoilPct(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Loan Service<input type="number" value={debtSvc} onChange={(e) => setDebtSvc(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
          </div>
          <div className="rounded-xl bg-slate-900 text-white p-4 text-xs space-y-1">
            <div className="flex justify-between"><span>Spoilage Loss:</span><strong className="text-rose-300">{formatMoney(spoilCost, currency)}</strong></div>
            <div className="flex justify-between text-emerald-300 text-sm font-black pt-1 border-t border-white/15">
              <span>Net Monthly Cash Flow:</span><span>{formatMoney(netFarmCf, currency)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-extrabold">Personal Financial Statement</h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label>Salary<input type="number" value={salary} onChange={(e) => setSalary(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Agri Passive<input type="number" value={passive} onChange={(e) => setPassive(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Living &amp; Tax<input type="number" value={living} onChange={(e) => setLiving(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Debt Pay<input type="number" value={pDebt} onChange={(e) => setPDebt(Number(e.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs space-y-2">
            <div className="flex justify-between"><span>Net Cash Flow:</span><strong>{formatMoney(salary + passive - totExp, currency)}</strong></div>
            <div className="flex justify-between"><span>Freedom Ratio:</span><strong>{freedomRatio}%</strong></div>
            <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border">
              <div className="h-full bg-emerald-700" style={{ width: `${freedomRatio}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
