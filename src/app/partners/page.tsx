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
  lockedByExclusive?: boolean;
  sponsorScope: string;
  inGameMechanic: string;
}

export default function PartnersPage() {
  const [countryCode, setCountryCode] = useState("KE");
  const [homeCountryCode, setHomeCountryCode] = useState("KE");
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);
  const [geoSlots, setGeoSlots] = useState<GeoSlot[]>([]);
  const [slotId, setSlotId] = useState("bank");
  const [contractYears, setContractYears] = useState<1 | 3>(1);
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
          setHomeCountryCode(d.activeCountry);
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
  const floorLocal = contractYears === 3 ? price.threeYearLocal : price.oneYearLocal;
  const floorUsd = contractYears === 3 ? price.threeYearUsd : price.oneYearUsd;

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
        homeCountryCode,
        companyName,
        contactEmail,
        proposedProducts,
        bidAmountKes: Math.round(floorUsd * 129),
        currencyCode: price.currency,
        billingCycle: "annual",
        contractTermYears: contractYears,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Could not submit bid.");
    } else {
      setFeedback(
        `Bid submitted for ${price.countryName} (${contractYears}-Year Contract) at ${price.currency} ${bidAmountLocal.toLocaleString("en-US")} (~$${floorUsd.toLocaleString("en-US")}).`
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
            Geo-Fenced Regional Sponsor Marketplace &bull; 1-Year &amp; 3-Year Contracts
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#052017] mt-1">
            Own a Value-Chain Slot in Your Country—or Across Africa
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Every sector defaults to white-label <strong>Keyo</strong> branding displaying an Open Bid invitation until claimed. Sign up or renew for <strong>1 Year</strong> or lock in a <strong>3-Year contract (15% off)</strong>.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#d4a23a]/50 p-3.5 shadow-sm text-xs space-y-1.5">
          <div className="font-bold text-slate-500">
            Select Market Scope {detectedCountry ? `(Detected: ${detectedCountry})` : ""}
          </div>
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="rounded-xl border border-[#052017] px-3 py-2 text-sm font-bold bg-[#f8f4ec] text-[#052017]"
          >
            <option value="CONTINENTAL_EXCLUSIVE">Continental Exclusive — All 54 Countries Lockout (15.0x)</option>
            <option value="PAN_AFRICA">Pan-African Standard — Your Home Country + All Open Countries (6.0x)</option>
            {AFRICAN_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} Only ({c.currency})
              </option>
            ))}
          </select>
          <div className="text-[11px] font-semibold text-emerald-800">{price.scopeSummary}</div>
        </div>
      </div>

      {/* Clear 3-Tier Explanation Strip */}
      <div className="grid md:grid-cols-3 gap-4 text-xs">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="font-black text-[#052017] text-sm">1. National Geo-Fenced Slot</div>
          <p className="text-slate-600 mt-1">Visible <strong>only</strong> to players inside your chosen country (priced fairly by Tier A, B, or C economy size in local currency).</p>
        </div>
        <div className="rounded-2xl bg-[#f8f4ec] border-2 border-[#d4a23a] p-4 shadow-sm">
          <div className="font-black text-[#052017] text-sm">2. Pan-African Standard (6.0x)</div>
          <p className="text-slate-700 mt-1">Visible in <strong>your default/home country</strong> AND automatically displayed across <strong>every other African country</strong> whose national slot is still open.</p>
        </div>
        <div className="rounded-2xl bg-[#052017] text-white border border-[#d4a23a]/50 p-4 shadow-sm">
          <div className="font-black text-[#f3d27a] text-sm">3. Continental Exclusive (15.0x)</div>
          <p className="text-emerald-100/90 mt-1"><strong>100% exclusive naming rights</strong> across all 54 African countries—locks out national bidding so zero competitors appear in your category.</p>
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
                    1-Year: {sp.formattedOneYearLocal} <span className="font-medium text-slate-500">(${sp.oneYearUsd.toLocaleString()})</span>
                  </div>
                  <div className="text-[11px] font-bold text-[#c2592c]">
                    3-Year (15% Off): {sp.formattedThreeYearLocal} (${sp.threeYearUsd.toLocaleString()})
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={submitBid} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-[#052017]">Submit Sponsor Application</h2>
          <div className="text-xs font-semibold text-[#052017] bg-[#f8f4ec] border border-[#d4a23a]/40 p-3 rounded-xl space-y-1">
            <div>Scope: <strong>{price.countryName}</strong></div>
            <div className="text-[11px] text-slate-600">{price.scopeSummary}</div>
          </div>

          {countryCode === "PAN_AFRICA" && (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Your Default / Home Country</label>
              <select
                value={homeCountryCode}
                onChange={(e) => setHomeCountryCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {AFRICAN_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setContractYears(1)}
              className={`py-2.5 rounded-xl font-bold border ${contractYears === 1 ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}
            >
              1-Year Term ({price.formattedOneYearLocal})
            </button>
            <button
              type="button"
              onClick={() => setContractYears(3)}
              className={`py-2.5 rounded-xl font-bold border ${contractYears === 3 ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}
            >
              3-Year Term ({price.formattedThreeYearLocal})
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
            placeholder="Ad headline & products to feature in KEYO (e.g., Dairy Loans, Index Drought Cover, Certified Seeds)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Proposed {contractYears}-Year Bid ({price.currency} — Floor: {price.currency} {floorLocal.toLocaleString("en-US")})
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
            {submitting ? "Submitting..." : `Submit ${contractYears}-Year Bid`}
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
