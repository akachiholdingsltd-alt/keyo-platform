import Link from "next/link";
import DeckPreviewStrip from "@/components/DeckPreviewStrip";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { DEFAULT_PLATFORM_SETTINGS, type PlatformSettings } from "@/lib/game/data";

export const revalidate = 300;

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

  const supabase = createPublicSupabaseClient();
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
      {/* Full-Bleed African Golden-Hour Hero */}
      <section className="relative overflow-hidden bg-[#052017] text-white">
        <div className="absolute inset-0">
          <img
            src="/keyo-hero.webp"
            alt="African agribusiness harvest landscape"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#052017] via-[#052017]/90 to-[#052017]/55" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-22 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#c2592c]/25 border border-[#d4a23a]/50 text-[#f3d27a] text-xs font-bold uppercase tracking-widest">
              {settings.hero_badge}
            </span>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.08]">
              {settings.hero_headline}
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed">
              {settings.hero_subtext}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/lobby"
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] hover:brightness-110 text-white font-extrabold text-sm sm:text-base shadow-lg transition"
              >
                🎲 Play KEYO — Solo or Multiplayer
              </Link>
              <Link
                href="/partners"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d4a23a]/40 text-[#f3d27a] font-semibold text-sm sm:text-base transition"
              >
                Bid for a Partner Slot ({bankBrand})
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#052017]/90 border-2 border-[#d4a23a]/45 p-6 shadow-2xl space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src="/keyo-logo.webp"
                  alt="KEYO — The Agribusiness Wealth Game"
                  className="w-24 h-24 rounded-2xl border-2 border-[#d4a23a]/60 object-cover shadow-md"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-[#d4a23a]">Pan-African Edition</div>
                  <div className="text-xl font-black text-white mt-0.5">{settings.site_title}</div>
                  <div className="text-xs text-amber-200/80">The Agribusiness Wealth Game</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#0b3b2c]/70 p-3.5 border border-[#d4a23a]/20">
                  <div className="text-2xl font-black text-[#f3d27a]">54</div>
                  <div className="text-xs text-emerald-100/80">African Countries &amp; Trade</div>
                </div>
                <div className="rounded-xl bg-[#0b3b2c]/70 p-3.5 border border-[#d4a23a]/20">
                  <div className="text-2xl font-black text-emerald-300">90 Cards</div>
                  <div className="text-xs text-emerald-100/80">Deals, Crises &amp; Doodads</div>
                </div>
                <div className="rounded-xl bg-[#0b3b2c]/70 p-3.5 border border-[#d4a23a]/20">
                  <div className="text-2xl font-black text-white">20 Roles</div>
                  <div className="text-xs text-emerald-100/80">Across the Value Chain</div>
                </div>
                <div className="rounded-xl bg-[#0b3b2c]/70 p-3.5 border border-[#d4a23a]/20">
                  <div className="text-2xl font-black text-[#f3d27a]">{settings.community_impact_pct}%</div>
                  <div className="text-xs text-emerald-100/80">{settings.community_fund_name}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="african-ribbon" />

      {/* Warm Family Game-Night Showcase + 4-Step How to Play */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-6">
        <div className="bg-white rounded-3xl border-2 border-[#d4a23a]/35 shadow-lg overflow-hidden grid lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 h-full">
            <img
              src="/keyo-family-night.webp"
              alt="African family enjoying KEYO board game night together"
              className="w-full h-full object-cover min-h-[280px]"
            />
          </div>
          <div className="lg:col-span-6 p-6 sm:p-10 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-[#c2592c] text-xs font-extrabold uppercase tracking-wider">
              For Everyone Interested in Agriculture &bull; 1 to 6 Players
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#052017] leading-tight">
              Roll the Dice. Build an African Agribusiness Empire.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Built for anyone with an interest in agriculture—from farmers, agripreneurs, students, and cooperative teams to friends and families—KEYO turns real value-chain investing and cross-border African trade into an engaging, competitive game.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-3 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30">
                <div className="font-black text-[#052017]">1. Pick Country &amp; Role</div>
                <div className="text-slate-600 mt-0.5">Draw from 20 careers &amp; 54 African nations.</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30">
                <div className="font-black text-[#052017]">2. Grow Cash Flow</div>
                <div className="text-slate-600 mt-0.5">Buy poultry, dairy, cold-chain &amp; export assets.</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30">
                <div className="font-black text-[#052017]">3. Beat Real Shocks</div>
                <div className="text-slate-600 mt-0.5">Use insurance, lawyers &amp; AfCFTA trade routes.</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30">
                <div className="font-black text-[#052017]">4. Win Your Dream!</div>
                <div className="text-slate-600 mt-0.5">Hit the Fast Track &amp; claim your dream empire.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Monopoly-Style Fanned Deck Cards Preview */}
      <DeckPreviewStrip />

      {/* 8 Shifts Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c2592c]">The {settings.site_title} Philosophy</p>
            <h2 className="text-2xl sm:text-3xl font-black text-[#052017] mt-1">8 Shifts That Turn Farming Into Generational Wealth</h2>
          </div>
          <Link href="/lobby" className="text-sm font-extrabold text-[#c2592c] hover:underline">
            Practice all 8 shifts on the board &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto rounded-2xl border-2 border-[#d4a23a]/35 bg-white shadow-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#052017] text-white">
                <th className="py-4 px-4 font-bold w-14 text-[#f3d27a]">#</th>
                <th className="py-4 px-4 font-bold">Mindset Area</th>
                <th className="py-4 px-4 font-bold">Traditional Subsistence Trap</th>
                <th className="py-4 px-4 font-bold text-[#f3d27a]">The {settings.site_title} Agribusiness Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/10">
              {RULES.map(([area, trad, keyo], idx) => (
                <tr key={area} className="hover:bg-[#f8f4ec] transition">
                  <td className="py-3.5 px-4">
                    <span className="inline-flex w-7 h-7 rounded-full bg-[#052017] text-[#f3d27a] font-black text-xs items-center justify-center">
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#052017]">{area}</td>
                  <td className="py-3.5 px-4 text-slate-600">{trad}</td>
                  <td className="py-3.5 px-4 font-semibold text-[#0b3b2c]">{keyo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
