"use client";

import { useState } from "react";
import { AFRICAN_COUNTRIES } from "@/lib/game/africa_trade";
import { DEFAULT_SPONSOR_SLOTS, formatMoney } from "@/lib/game/data";

export default function PartnersPage() {
  const [slotId, setSlotId] = useState("bank");
  const [countryCode, setCountryCode] = useState("PAN_AFRICA");
  const [companyName, setCompanyName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [proposedProducts, setProposedProducts] = useState("");
  const [bidAmountKes, setBidAmountKes] = useState(2500000);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedSlot = DEFAULT_SPONSOR_SLOTS.find((s) => s.id === slotId) ?? DEFAULT_SPONSOR_SLOTS[0];

  async function submitBid(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch("/api/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId, countryCode, companyName, contactEmail, proposedProducts, bidAmountKes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Could not submit bid.");
    } else {
      setFeedback(
        data.message ||
          `Bid submitted for ${selectedSlot.slotName} (${countryCode}) at ${formatMoney(bidAmountKes)}.`
      );
      setCompanyName("");
      setContactEmail("");
      setProposedProducts("");
    }
    setSubmitting(false);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">Pan-African B2B Value-Chain Bidding Portal</span>
        <h1 className="text-2xl sm:text-3xl font-black text-[#052017] mt-1">Bid to Brand a Slot Across Any of 54 African Markets</h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Banks, insurers, logistics carriers, agrovets, and agri-law practices can bid for a single national market (e.g., Kenya, Ghana, Nigeria, South Africa) or the Pan-African tier—starting with <strong>Keyo Bank</strong> at the center of the board.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-3">
          {DEFAULT_SPONSOR_SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSlotId(s.id);
                setBidAmountKes(s.floorBidKes);
              }}
              className={`text-left rounded-2xl border p-4 transition ${
                slotId === s.id
                  ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a]/50"
                  : "border-slate-200 bg-white hover:border-[#d4a23a]"
              }`}
            >
              <div className="flex justify-between gap-2 items-center">
                <span className="font-extrabold text-sm text-slate-900">{s.slotName}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                  Open Bid
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-2">{s.inGameMechanic}</p>
              <div className="text-xs font-extrabold text-[#052017] mt-2">
                Floor Bid: {formatMoney(s.floorBidKes)}/yr
              </div>
            </button>
          ))}
        </div>

        <form onSubmit={submitBid} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-black text-[#052017]">Submit Slot Bid</h2>
          <div className="text-xs font-semibold text-[#052017] bg-[#f8f4ec] border border-[#d4a23a]/40 p-3 rounded-xl">
            Slot: <strong>{selectedSlot.slotName}</strong> (Default: {selectedSlot.defaultBrand})
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Market Scope (Pan-Africa or Specific Country)</label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="PAN_AFRICA">All 54 African Countries (Pan-African Tier)</option>
              {AFRICAN_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name} ({c.region} Africa)</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company / Bank / Carrier Name"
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
            placeholder="Real products/routes to integrate (e.g., PAPSS Trade Settlement, Dairy Loans, Air Cargo NBO–ACC)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Annual Bid Amount (KES)</label>
            <input
              type="number"
              required
              min={selectedSlot.floorBidKes}
              step={100000}
              value={bidAmountKes}
              onChange={(e) => setBidAmountKes(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-bold text-sm"
          >
            {submitting ? "Submitting..." : `Submit Bid (${formatMoney(bidAmountKes)})`}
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
