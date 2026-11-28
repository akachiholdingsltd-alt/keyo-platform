"use client";

import { useEffect, useState } from "react";
import { AFRICAN_COUNTRIES } from "@/lib/game/africa_trade";
import { DEFAULT_SPONSOR_SLOTS } from "@/lib/game/data";
import { getLocalizedSlotPrice } from "@/lib/game/pricing";

interface GeoSlot {
  id: string;
  slotName: string;
  defaultBrand: string;
  activeBrand: string;
  isSponsored: boolean;
  sponsorScope: string;
  inGameMechanic: string;
}

export default function PartnersPage() {
  const [countryCode, setCountryCode] = useState("KE");
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);
  const [geoSlots, setGeoSlots] = useState<GeoSlot[]>([]);
  const [slotId, setSlotId] = useState("bank");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");
  const [companyName, setCompanyName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [proposedProducts, setProposedProducts] = useState("");
  const [bidAmountLocal, setBidAmountLocal] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/geo-sponsors")
      .then((r) => r.json())
      .then((d) => {
        if (d?.activeCountry) {
          setCountryCode(d.activeCountry);
          setDetectedCountry(d.detectedCountry || d.activeCountry);
        }
        if (Array.isArray(d?.slots)) setGeoSlots(d.slots);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`/api/geo-sponsors?country=${encodeURIComponent(countryCode)}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.slots)) setGeoSlots(d.slots);
      })
      .catch(() => {});
  }, [countryCode]);

  const price = getLocalizedSlotPrice(slotId, countryCode);
  const floorLocal = billingCycle === "annual" ? price.annualLocal : price.monthlyLocal;
  const floorUsd = billingCycle === "annual" ? price.annualUsd : price.monthlyUsd;

  useEffect(() => {
    setBidAmountLocal(floorLocal);
  }, [floorLocal]);

  const slotsToRender: GeoSlot[] =
    geoSlots.length > 0
      ? geoSlots
      : DEFAULT_SPONSOR_SLOTS.map((s) => ({
          id: s.id,
          slotName: s.slotName,
          defaultBrand: s.defaultBrand,
          activeBrand: s.defaultBrand,
          isSponsored: false,
          sponsorScope: "DEFAULT",
          inGameMechanic: s.inGameMechanic,
        }));

  async function submitBid(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch("/api/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slotId,
        countryCode,
        companyName,
        contactEmail,
        proposedProducts,
        bidAmountKes: Math.round(floorUsd * 129),
        currencyCode: price.currency,
        billingCycle,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Could not submit bid.");
    } else {
      setFeedback(
        `Bid submitted for ${price.countryName} (${billingCycle}) at ${price.currency} ${bidAmountLocal.toLocaleString("en-US")} (~$${floorUsd.toLocaleString("en-US")}).`
      );
      setCompanyName("");
      setContactEmail("");
      setProposedProducts("");
    }
    setSubmitting(false);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">
            Geo-Fenced Regional Sponsor Marketplace &bull; Standardized Local-Currency Pricing
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#052017] mt-1">
            Own a Value-Chain Slot Exclusively in Your Country
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Sponsors are strictly geo-fenced: a bank that wins <strong>Kenya</strong> appears only to Kenyan players, while a bank that wins <strong>Ghana</strong> appears only to Ghanaian players. Standardized USD rates convert automatically into each country&apos;s currency and market tier.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#d4a23a]/50 p-3.5 shadow-sm text-xs space-y-1.5">
          <div className="font-bold text-slate-500">
            Preview Market {detectedCountry ? `(Auto-detected: ${detectedCountry})` : ""}
          </div>
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="rounded-xl border border-[#052017] px-3 py-2 text-sm font-bold bg-[#f8f4ec] text-[#052017]"
          >
            <option value="CONTINENTAL_EXCLUSIVE">Continental Exclusive — All 54 Countries Lockout (15.0x — USD)</option>
            <option value="PAN_AFRICA">Pan-African Standard — All 54 Countries Fallback (6.0x — USD)</option>
            {AFRICAN_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.currency})
              </option>
            ))}
          </select>
          <div className="text-[11px] font-semibold text-emerald-800">{price.tierLabel}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
          {slotsToRender.map((s) => {
            const sp = getLocalizedSlotPrice(s.id, countryCode);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlotId(s.id)}
                className={`text-left rounded-2xl border p-4 transition ${
                  slotId === s.id
                    ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a]/50"
                    : "border-slate-200 bg-white hover:border-[#d4a23a]"
                }`}
              >
                <div className="flex justify-between gap-2 items-center">
                  <span className="font-extrabold text-sm text-slate-900">{s.slotName}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.isSponsored ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                    {s.isSponsored ? `Active: ${s.activeBrand}` : `${s.defaultBrand} • Open Bid`}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-2">{s.inGameMechanic}</p>
                <div className="mt-2.5 pt-2 border-t border-slate-100 text-xs space-y-0.5">
                  <div className="font-black text-[#052017]">
                    {sp.formattedMonthlyLocal}/mo <span className="font-medium text-slate-500">(${sp.monthlyUsd}/mo)</span>
                  </div>
                  <div className="text-[11px] font-bold text-[#c2592c]">
                    Annual (2 mo free): {sp.formattedAnnualLocal}/yr (${sp.annualUsd}/yr)
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={submitBid} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-[#052017]">Submit Geo-Fenced Bid</h2>
          <div className="text-xs font-semibold text-[#052017] bg-[#f8f4ec] border border-[#d4a23a]/40 p-3 rounded-xl space-y-1">
            <div>Market: <strong>{price.countryName}</strong> ({price.currency})</div>
            <div>Pricing Tier: <strong>{price.tierLabel}</strong></div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`py-2 rounded-xl font-bold border ${billingCycle === "monthly" ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}
            >
              Monthly ({price.formattedMonthlyLocal})
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("annual")}
              className={`py-2 rounded-xl font-bold border ${billingCycle === "annual" ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}
            >
              Annual ({price.formattedAnnualLocal})
            </button>
          </div>

          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company / Bank / Insurer Name"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Official Partnerships Email"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            value={proposedProducts}
            onChange={(e) => setProposedProducts(e.target.value)}
            placeholder="Products to integrate locally (e.g., Dairy Loans, Index Drought Cover, Certified Seeds)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Your Bid ({price.currency} — Floor: {price.currency} {floorLocal.toLocaleString("en-US")})
            </label>
            <input
              type="number"
              required
              min={floorLocal}
              value={bidAmountLocal}
              onChange={(e) => setBidAmountLocal(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-bold text-sm"
          >
            {submitting ? "Submitting..." : `Submit ${price.countryName} Bid`}
          </button>
          {feedback && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-semibold text-amber-950">
              {feedback}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
