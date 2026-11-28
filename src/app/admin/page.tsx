"use client";

import { useEffect, useState } from "react";
import { AFRICAN_COUNTRIES } from "@/lib/game/africa_trade";
import { DEFAULT_PLATFORM_SETTINGS, DEFAULT_SPONSOR_SLOTS, formatMoney, type PlatformSettings } from "@/lib/game/data";

interface BidRow {
  id: string;
  slot_id: string;
  country_code?: string;
  company_name: string;
  proposed_products: string;
  bid_amount_kes: number;
  contract_term_years?: number;
  status: string;
}

interface FeedbackRow {
  id: string;
  slot_id: string;
  country_code: string;
  client_brand: string;
  player_name: string;
  player_country: string;
  comment: string;
  created_at: string;
}

interface AnalyticsReport {
  totalEvents: number;
  byEvent: Record<string, number>;
  byCountry: Record<string, number>;
  byRegion: Record<string, number>;
  byProfession: Record<string, number>;
}

interface ClientAdRow {
  slot_id: string;
  country_code: string;
  home_country_code?: string;
  active_brand: string;
  ad_headline?: string;
  ad_description?: string;
  cta_url?: string;
  contract_term_years?: number;
  starts_at?: string;
  expires_at?: string;
  is_active?: boolean;
}

export default function AdminDashboardPage() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [bids, setBids] = useState<BidRow[]>([]);
  const [clients, setClients] = useState<ClientAdRow[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackRow[]>([]);
  const [report, setReport] = useState<AnalyticsReport>({ totalEvents: 0, byEvent: {}, byCountry: {}, byRegion: {}, byProfession: {} });
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Per-Client Ad Editor Form State
  const [cSlotId, setCSlotId] = useState("bank");
  const [cCountry, setCCountry] = useState("KE");
  const [cHomeCountry, setCHomeCountry] = useState("KE");
  const [cBrand, setCBrand] = useState("");
  const [cHeadline, setCHeadline] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cUrl, setCUrl] = useState("");
  const [cYears, setCYears] = useState<1 | 3>(1);

  async function loadAll() {
    const [setRes, bidRes, cliRes, fbRes, repRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/bids"),
      fetch("/api/admin/clients"),
      fetch("/api/feedback"),
      fetch("/api/analytics"),
    ]);
    const setData = await setRes.json();
    const bidData = await bidRes.json();
    const cliData = await cliRes.json();
    const fbData = await fbRes.json();
    const repData = await repRes.json();
    if (setData.settings) setSettings(setData.settings);
    if (Array.isArray(bidData.bids)) setBids(bidData.bids);
    if (Array.isArray(cliData.clients)) setClients(cliData.clients);
    if (Array.isArray(fbData.feedback)) setFeedbackList(fbData.feedback);
    if (repData && typeof repData.totalEvents === "number") setReport(repData);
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
    setMsg(res.ok ? "Platform settings & Community Impact % saved live!" : data.error || "Failed to save.");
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
    if (res.ok) {
      setMsg(`Approved! "${data.activatedBrand}" is now live for ${data.slotId} (${data.countryCode}).`);
      loadAll();
    } else {
      setMsg(data.error || "Approval failed.");
    }
  }

  async function handleSaveClientAd(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin,
        action: "upsert",
        slotId: cSlotId,
        countryCode: cCountry,
        homeCountryCode: cHomeCountry,
        activeBrand: cBrand,
        adHeadline: cHeadline,
        adDescription: cDesc,
        ctaUrl: cUrl,
        contractTermYears: cYears,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Client "${cBrand}" saved for ${cYears} Year(s) in ${cCountry}!`);
      loadAll();
    } else {
      setMsg(data.error || "Could not save client ad.");
    }
  }

  async function handleRenewClient(c: ClientAdRow, years: 1 | 3) {
    const res = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin,
        action: "upsert",
        slotId: c.slot_id,
        countryCode: c.country_code,
        homeCountryCode: c.home_country_code || "KE",
        activeBrand: c.active_brand,
        adHeadline: c.ad_headline || "",
        adDescription: c.ad_description || "",
        ctaUrl: c.cta_url || "",
        contractTermYears: years,
        isActive: true,
      }),
    });
    if (res.ok) {
      setMsg(`Renewed "${c.active_brand}" (${c.country_code}) for ${years} Year(s)!`);
      loadAll();
    }
  }

  async function handleDeleteClient(c: ClientAdRow) {
    const res = await fetch("/api/admin/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "delete", slotId: c.slot_id, countryCode: c.country_code }),
    });
    if (res.ok) {
      setMsg(`Removed "${c.active_brand}" from ${c.country_code} — reverted to white-label Keyo Open Bid.`);
      loadAll();
    }
  }

  function loadClientIntoEditor(c: ClientAdRow) {
    setCSlotId(c.slot_id);
    setCCountry(c.country_code);
    setCHomeCountry(c.home_country_code || "KE");
    setCBrand(c.active_brand);
    setCHeadline(c.ad_headline || "");
    setCDesc(c.ad_description || "");
    setCUrl(c.cta_url || "");
    setCYears(c.contract_term_years === 3 ? 3 : 1);
    setMsg(`Editing client dashboard for "${c.active_brand}" (${c.country_code}).`);
  }

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">Owner Control Center</span>
          <h1 className="text-2xl font-black text-[#052017]">KEYO Admin &amp; Client Dashboard</h1>
          <p className="text-xs text-slate-600">
            Enter your Admin PIN to manage client ad campaigns (1-Year / 3-Year contracts), approve bids, and edit site settings (default: <code>KEYO2026</code>).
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
            className="w-full py-2.5 rounded-xl bg-[#052017] text-[#f3d27a] font-bold text-sm"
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">Owner CMS &amp; Client Ad Manager</span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#052017]">KEYO Admin Dashboard</h1>
        </div>
        <button type="button" onClick={() => setUnlocked(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold">
          Lock Admin
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs font-bold text-amber-950">
          {msg}
        </div>
      )}

      {/* SECTION 1: PER-CLIENT AD DASHBOARD (Add / Edit / Set 1-Year or 3-Year Duration / Renew) */}
      <div className="bg-white rounded-2xl border-2 border-[#d4a23a]/40 p-6 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-black text-[#052017]">1. Client Ad Dashboards (1-Year &amp; 3-Year Contracts)</h2>
          <p className="text-xs text-slate-600">Add or edit any sponsor client&apos;s ad headline, description, product link, market scope, and 1-year or 3-year contract duration.</p>
        </div>

        <form onSubmit={handleSaveClientAd} className="grid md:grid-cols-12 gap-4 bg-[#f8f4ec] p-5 rounded-2xl border border-[#d4a23a]/30 text-xs">
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Value-Chain Sector Slot</label>
            <select value={cSlotId} onChange={(e) => setCSlotId(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm">
              {DEFAULT_SPONSOR_SLOTS.map((s) => (
                <option key={s.id} value={s.id}>{s.slotName}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Geo-Fenced Scope</label>
            <select value={cCountry} onChange={(e) => setCCountry(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm">
              <option value="CONTINENTAL_EXCLUSIVE">Continental Exclusive (All 54 Lockout)</option>
              <option value="PAN_AFRICA">Pan-African Standard (Home + Open Countries)</option>
              {AFRICAN_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name} Only ({c.code})</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Contract Duration (Sign-up / Renewal)</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setCYears(1)} className={`py-2 rounded-xl font-bold border ${cYears === 1 ? "bg-[#052017] text-[#f3d27a]" : "bg-white"}`}>1 Year</button>
              <button type="button" onClick={() => setCYears(3)} className={`py-2 rounded-xl font-bold border ${cYears === 3 ? "bg-[#052017] text-[#f3d27a]" : "bg-white"}`}>3 Years</button>
            </div>
          </div>

          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Client Brand Name</label>
            <input type="text" required value={cBrand} onChange={(e) => setCBrand(e.target.value)} placeholder="e.g. Savannah AgriBank" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Ad Headline</label>
            <input type="text" value={cHeadline} onChange={(e) => setCHeadline(e.target.value)} placeholder="e.g. 0% Interest Tractor Finance" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Product / Website Link (Optional)</label>
            <input type="url" value={cUrl} onChange={(e) => setCUrl(e.target.value)} placeholder="https://client-website.com" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-9">
            <label className="font-bold text-slate-700">Ad Description &amp; In-Game Product Details</label>
            <input type="text" value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Describe the client's real agri-loan, insurance policy, or logistics offer shown to players..." className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-3 flex items-end">
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-extrabold text-xs">
              Save Client Ad ({cYears} Yr)
            </button>
          </div>
        </form>

        {/* Active Client Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.length === 0 ? (
            <div className="text-xs text-slate-500 col-span-full">No active client ads yet—add a client above or approve an incoming bid below.</div>
          ) : (
            clients.map((c) => {
              const expDate = c.expires_at ? new Date(c.expires_at).toLocaleDateString() : "—";
              const isExpired = c.expires_at ? new Date(c.expires_at) < new Date() : false;
              return (
                <div key={`${c.slot_id}_${c.country_code}`} className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs bg-white shadow-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-black text-sm text-[#052017]">{c.active_brand}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isExpired ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-900"}`}>
                      {isExpired ? "Expired" : `${c.contract_term_years || 1}-Yr Active`}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-[#c2592c] uppercase">
                    Slot: {c.slot_id} &bull; Scope: {c.country_code}
                  </div>
                  {c.ad_headline && <div className="font-bold text-slate-800">{c.ad_headline}</div>}
                  <p className="text-slate-600">{c.ad_description || "No ad description set yet."}</p>
                  <div className="text-[11px] text-slate-500">Expires: <strong>{expDate}</strong></div>
                  {/* Client Product Feedback & Suggestions Inbox */}
                  <div className="rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30 p-2.5 space-y-1">
                    <div className="font-extrabold text-[10px] uppercase text-[#c2592c]">
                      Player Product Feedback ({feedbackList.filter((f) => f.client_brand === c.active_brand || (f.slot_id === c.slot_id && f.country_code === c.country_code)).length})
                    </div>
                    {feedbackList
                      .filter((f) => f.client_brand === c.active_brand || (f.slot_id === c.slot_id && f.country_code === c.country_code))
                      .slice(0, 3)
                      .map((f) => (
                        <div key={f.id} className="text-[11px] text-slate-700 border-t border-amber-900/10 pt-1">
                          <strong>{f.player_name} ({f.player_country}):</strong> &ldquo;{f.comment}&rdquo;
                        </div>
                      ))}
                    {feedbackList.filter((f) => f.client_brand === c.active_brand || (f.slot_id === c.slot_id && f.country_code === c.country_code)).length === 0 && (
                      <div className="text-[10px] text-slate-500 italic">No player product suggestions yet.</div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    <button type="button" onClick={() => loadClientIntoEditor(c)} className="px-2.5 py-1 rounded-lg bg-[#052017] text-[#f3d27a] font-bold">Edit</button>
                    <button type="button" onClick={() => handleRenewClient(c, 1)} className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold">Renew +1 Yr</button>
                    <button type="button" onClick={() => handleRenewClient(c, 3)} className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold">Renew +3 Yrs</button>
                    <button type="button" onClick={() => handleDeleteClient(c)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">Remove</button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECTION 2: INCOMING BIDS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-[#052017]">2. Incoming Partner Bids ({bids.length})</h2>
        {bids.length === 0 ? (
          <p className="text-xs text-slate-500">No incoming bids yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-slate-500 uppercase">
                  <th className="py-2 pr-3">Company</th>
                  <th className="py-2 pr-3">Slot &amp; Scope</th>
                  <th className="py-2 pr-3">Term</th>
                  <th className="py-2 pr-3">Bid</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bids.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">{b.company_name}</td>
                    <td className="py-2.5 pr-3 uppercase font-semibold text-emerald-800">{b.slot_id} ({b.country_code || "KE"})</td>
                    <td className="py-2.5 pr-3">{b.contract_term_years || 1} Yr</td>
                    <td className="py-2.5 pr-3 font-extrabold">{formatMoney(b.bid_amount_kes)}</td>
                    <td className="py-2.5 text-right">
                      <button type="button" onClick={() => handleApproveBid(b.id)} className="px-3 py-1.5 rounded-lg bg-[#052017] text-[#f3d27a] font-bold">
                        Approve &amp; Activate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SECTION 3: SITE COPY & COMMUNITY IMPACT % */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#052017]">3. Edit Site Copy &amp; Community Impact %</h2>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">
            {saving ? "Saving..." : "Save Live Changes"}
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <label>Platform Name<input type="text" value={settings.site_title} onChange={(e) => setSettings({ ...settings, site_title: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
          <label>Community Impact %<input type="number" min={0} max={100} step={0.5} value={settings.community_impact_pct} onChange={(e) => setSettings({ ...settings, community_impact_pct: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-emerald-400 px-3 py-2 text-sm font-bold" /></label>
          <label>USD Rate (KES/$1)<input type="number" min={1} value={settings.usd_exchange_rate} onChange={(e) => setSettings({ ...settings, usd_exchange_rate: Number(e.target.value) })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <label>Announcement Bar<input type="text" value={settings.announcement_text} onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
          <label>Hero Headline<input type="text" value={settings.hero_headline} onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
        </div>
      </form>

      {/* SECTION 4: PLAYER BEHAVIOR & SPONSOR INTELLIGENCE REPORT */}
      <div className="bg-white rounded-2xl border-2 border-[#052017]/20 p-6 shadow-sm space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#052017]">4. Player Behavior &amp; Sponsor Intelligence Report</h2>
            <p className="text-slate-600">Aggregated in-app player behavior across regions, countries, and professions to curate gameplay and help sponsors tailor products.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const lines = [
                "Category,Metric,Count",
                ...Object.entries(report.byRegion).map(([k, v]) => `Region,${k},${v}`),
                ...Object.entries(report.byCountry).map(([k, v]) => `Country,${k},${v}`),
                ...Object.entries(report.byProfession).map(([k, v]) => `Profession,${k},${v}`),
                ...Object.entries(report.byEvent).map(([k, v]) => `Event,${k},${v}`),
              ];
              const blob = new Blob([lines.join("\n")], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "keyo-sponsor-intelligence-report.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] font-bold"
          >
            Export Sponsor CSV Report
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#f8f4ec] p-3.5 border border-[#d4a23a]/30">
            <div className="font-bold text-slate-500 uppercase text-[10px]">Total Captured Events</div>
            <div className="text-2xl font-black text-[#052017] mt-1">{report.totalEvents}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border">
            <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">Active Regions</div>
            {Object.entries(report.byRegion).length === 0 ? <span className="text-slate-400">No data yet</span> : Object.entries(report.byRegion).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><strong>{v}</strong></div>)}
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border">
            <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">Top Countries</div>
            {Object.entries(report.byCountry).length === 0 ? <span className="text-slate-400">No data yet</span> : Object.entries(report.byCountry).slice(0, 5).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><strong>{v}</strong></div>)}
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border">
            <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">Popular Professions</div>
            {Object.entries(report.byProfession).length === 0 ? <span className="text-slate-400">No data yet</span> : Object.entries(report.byProfession).slice(0, 5).map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><strong>{v}</strong></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
