import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEFAULT_PLATFORM_SETTINGS, type PlatformSettings } from "@/lib/game/data";

export const dynamic = "force-dynamic";

const RULES = [
  ["Where You Sell", "Sell raw produce at farmgate to brokers during harvest gluts.", "Use cold storage, aggregation, and grading to capture off-season prices."],
  ["Role in the Chain", "Treat agriculture as only manual tilling.", "Own cash-flowing assets across logistics, agrovets, processing, and export."],
  ["Credit & Debt", "Avoid formal finance or borrow informally for consumption.", "Use structured agri-finance for cash-flowing productive assets."],
  ["Weather & Risk", "Rely solely on rain-fed seasons and absorb drought losses personally.", "Pair solar irrigation with agricultural insurance to turn climate shocks into managed costs."],
  ["Land & Contracts", "Transact on handshake deals without surveys or written terms.", "Work with land surveyors and agri-lawyers to secure titles, leases, and export offtake contracts."],
  ["Farm Design", "Expand haphazardly with high water and labor waste.", "Leverage farm architects and agronomists to build high-yield, circular layouts."],
  ["Financial Tracking", "Mix household pockets with farm revenue and guess profit.", "Track a live Income Statement & Balance Sheet until passive income exceeds expenses."],
  ["Community Scale", "Compete alone against large aggregators and foreign buyers.", "Pool volume through cooperatives and SACCOs to unlock institutional credit and export scale."],
];

export default async function HomePage() {
  let settings: PlatformSettings = DEFAULT_PLATFORM_SETTINGS;
  let bankBrand = "Keyo Bank";

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const [{ data: sData }, { data: bankSlot }] = await Promise.all([
      supabase.from("platform_settings").select("*").eq("id", "default").maybeSingle(),
      supabase.from("sponsor_slots").select("active_brand, default_brand").eq("id", "bank").maybeSingle(),
    ]);
    if (sData) settings = { ...DEFAULT_PLATFORM_SETTINGS, ...sData };
    if (bankSlot) bankBrand = bankSlot.active_brand || bankSlot.default_brand || "Keyo Bank";
  }

  return (
    <div>
      <section className="bg-emerald-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              {settings.hero_badge}
            </span>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {settings.hero_headline}
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed">
              {settings.hero_subtext}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/lobby"
                className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-emerald-950 font-extrabold text-sm sm:text-base transition"
              >
                Enter Multiplayer Lobby
              </Link>
              <Link
                href="/partners"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm sm:text-base transition"
              >
                Bid for a Partner Slot ({bankBrand})
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white/10 border border-white/15 p-6 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Platform Architecture</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-900/70 p-3.5 border border-white/10">
                <div className="text-2xl font-black text-amber-400">20</div>
                <div className="text-xs text-emerald-100/80">Value-Chain Professions</div>
              </div>
              <div className="rounded-xl bg-emerald-900/70 p-3.5 border border-white/10">
                <div className="text-2xl font-black text-emerald-300">90 Cards</div>
                <div className="text-xs text-emerald-100/80">Deals, Shocks &amp; Mega Deals</div>
              </div>
              <div className="rounded-xl bg-emerald-900/70 p-3.5 border border-white/10">
                <div className="text-2xl font-black text-white">2–6</div>
                <div className="text-xs text-emerald-100/80">Realtime Players + Chat</div>
              </div>
              <div className="rounded-xl bg-emerald-900/70 p-3.5 border border-white/10">
                <div className="text-2xl font-black text-amber-300">{settings.community_impact_pct}%</div>
                <div className="text-xs text-emerald-100/80">{settings.community_fund_name}</div>
              </div>
            </div>
            <div className="rounded-xl bg-emerald-900/80 border border-emerald-400/25 p-3.5 text-xs text-emerald-100">
              <strong className="text-amber-300">Active In-Game Bank:</strong> Powered by <strong>{bankBrand}</strong>—commercial banks, SACCOs, and agri-lenders can bid in Partner Bidding to claim this slot.
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-800">The {settings.site_title} Philosophy</p>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">8 Shifts That Turn Farming Into Generational Wealth</h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-emerald-950 text-white">
                <th className="py-3.5 px-4 font-bold w-12">#</th>
                <th className="py-3.5 px-4 font-bold">Mindset Area</th>
                <th className="py-3.5 px-4 font-bold">Traditional Subsistence Trap</th>
                <th className="py-3.5 px-4 font-bold text-amber-300">The {settings.site_title} Agribusiness Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RULES.map(([area, trad, keyo], idx) => (
                <tr key={area} className="hover:bg-emerald-50/40">
                  <td className="py-3 px-4 font-bold text-emerald-800">{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold">{area}</td>
                  <td className="py-3 px-4 text-slate-600">{trad}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{keyo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
