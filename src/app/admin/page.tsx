"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PLATFORM_SETTINGS, formatMoney, type PlatformSettings } from "@/lib/game/data";

interface SlotRow {
  id: string;
  slot_name: string;
  status: string;
  default_brand: string;
  active_brand: string | null;
  floor_bid_kes: number;
}

interface BidRow {
  id: string;
  slot_id: string;
  company_name: string;
  proposed_products: string;
  bid_amount_kes: number;
  status: string;
  created_at: string;
}

export default function AdminDashboardPage() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [bids, setBids] = useState<BidRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    const [setRes, bidRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/bids"),
    ]);
    const setData = await setRes.json();
    const bidData = await bidRes.json();
    if (setData.settings) setSettings(setData.settings);
    if (Array.isArray(bidData.slots)) setSlots(bidData.slots);
    if (Array.isArray(bidData.bids)) setBids(bidData.bids);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, settings }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Could not save settings.");
    } else {
      setSettings(data.settings || settings);
      setMsg("Platform settings & Community Impact % saved live!");
    }
    setSaving(false);
  }

  async function handleApproveBid(bidId: string) {
    setMsg(null);
    const res = await fetch("/api/admin/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "approve_bid", bidId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed to approve bid.");
    } else {
      setMsg(`Approved! Live slot "${data.slotId}" is now branded as "${data.activatedBrand}".`);
      loadAll();
    }
  }

  async function handleResetSlot(slotId: string) {
    setMsg(null);
    const res = await fetch("/api/admin/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "reset_slot", slotId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed to reset slot.");
    } else {
      setMsg(`Slot "${slotId}" reset to default white-label branding (open for bidding).`);
      loadAll();
    }
  }

  async function handleQuickSlotOverride(slotId: string, activeBrand: string, floorBidKes: number) {
    setMsg(null);
    const res = await fetch("/api/admin/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "override_slot", slotId, activeBrand, floorBidKes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed to update slot.");
    } else {
      setMsg(`Updated slot "${slotId}" live!`);
      loadAll();
    }
  }

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Owner Control Center</span>
          <h1 className="text-2xl font-black text-slate-900">KEYO Admin Dashboard</h1>
          <p className="text-xs text-slate-600">
            Enter your Admin PIN to edit site text, adjust the Community Impact %, and approve partner bids (default PIN: <code>KEYO2026</code> until you set <code>ADMIN_PIN</code> in Vercel).
          </p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter Admin PIN"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              if (pin.trim()) setUnlocked(true);
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white font-bold text-sm"
          >
            Unlock Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Live Platform CMS &amp; Bidding Controls</span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">KEYO Admin Dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => setUnlocked(false)}
          className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          Lock Admin
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs font-bold text-amber-950">
          {msg}
        </div>
      )}

      {/* Section 1: Live Site & Community Impact % Editor */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">1. Edit Site Copy &amp; Community Impact %</h2>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold"
          >
            {saving ? "Saving..." : "Save Live Changes"}
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 text-xs">
          <label className="block">
            <span className="font-bold text-slate-700">Platform Brand Name</span>
            <input
              type="text"
              value={settings.site_title}
              onChange={(e) => setSettings({ ...settings, site_title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="font-bold text-slate-700">Community Impact Share (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={settings.community_impact_pct}
              onChange={(e) => setSettings({ ...settings, community_impact_pct: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-emerald-400 bg-emerald-50/40 px-3 py-2 text-sm font-bold"
            />
          </label>
          <label className="block">
            <span className="font-bold text-slate-700">USD Exchange Rate (KES per $1)</span>
            <input
              type="number"
              min={1}
              value={settings.usd_exchange_rate}
              onChange={(e) => setSettings({ ...settings, usd_exchange_rate: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <label className="block">
            <span className="font-bold text-slate-700">Top Announcement Bar Text</span>
            <input
              type="text"
              value={settings.announcement_text}
              onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="font-bold text-slate-700">Community Fund Name</span>
            <input
              type="text"
              value={settings.community_fund_name}
              onChange={(e) => setSettings({ ...settings, community_fund_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="font-bold text-slate-700">Hero Headline</span>
            <input
              type="text"
              value={settings.hero_headline}
              onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="font-bold text-slate-700">Hero Badge</span>
            <input
              type="text"
              value={settings.hero_badge}
              onChange={(e) => setSettings({ ...settings, hero_badge: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label className="block text-xs">
          <span className="font-bold text-slate-700">Hero Description</span>
          <textarea
            rows={2}
            value={settings.hero_subtext}
            onChange={(e) => setSettings({ ...settings, hero_subtext: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
      </form>

      {/* Section 2: Incoming Partner Bids */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-slate-900">2. Incoming Partner Bids ({bids.length})</h2>
        {bids.length === 0 ? (
          <p className="text-xs text-slate-500">No bids submitted yet. Submit a test bid on /partners to see it appear here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-slate-500 uppercase">
                  <th className="py-2 pr-3">Company</th>
                  <th className="py-2 pr-3">Slot</th>
                  <th className="py-2 pr-3">Proposed Products</th>
                  <th className="py-2 pr-3">Bid Amount</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bids.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">{b.company_name}</td>
                    <td className="py-2.5 pr-3 uppercase font-semibold text-emerald-800">{b.slot_id}</td>
                    <td className="py-2.5 pr-3 text-slate-600 max-w-xs">{b.proposed_products}</td>
                    <td className="py-2.5 pr-3 font-extrabold">{formatMoney(b.bid_amount_kes)}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${b.status === "accepted" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleApproveBid(b.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white font-bold"
                      >
                        Approve &amp; Activate Brand
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 3: Direct Value-Chain Slot Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-slate-900">3. Active Board Slots (Swap Keyo Bank or Any Slot)</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {slots.map((s) => (
            <SlotEditorCard
              key={s.id}
              slot={s}
              onSave={handleQuickSlotOverride}
              onReset={handleResetSlot}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function SlotEditorCard({
  slot,
  onSave,
  onReset,
}: {
  slot: SlotRow;
  onSave: (id: string, brand: string, floor: number) => void;
  onReset: (id: string) => void;
}) {
  const [brand, setBrand] = useState(slot.active_brand || "");
  const [floor, setFloor] = useState(slot.floor_bid_kes);

  return (
    <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs">
      <div className="flex justify-between items-center gap-2">
        <span className="font-extrabold text-slate-900">{slot.slot_name}</span>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${slot.active_brand ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-600"}`}>
          {slot.active_brand ? "Branded" : "Default"}
        </span>
      </div>
      <div className="text-slate-500">Default: <strong>{slot.default_brand}</strong></div>
      <input
        type="text"
        value={brand}
        onChange={(e) => setBrand(e.target.value)}
        placeholder={`Override brand (blank = ${slot.default_brand})`}
        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
      />
      <input
        type="number"
        value={floor}
        onChange={(e) => setFloor(Number(e.target.value))}
        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onSave(slot.id, brand, floor)}
          className="flex-1 py-1.5 rounded-lg bg-emerald-900 text-white font-bold"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => {
            setBrand("");
            onReset(slot.id);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
