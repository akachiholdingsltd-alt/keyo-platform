"use client";

import Link from "next/link";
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
}

interface AnalyticsEventRow {
  event_type: string;
  country_code: string;
  region: string;
  profession_id: string | null;
  metadata?: { path?: string };
  created_at: string;
}

interface AnalyticsReport {
  totalEvents: number;
  byEvent: Record<string, number>;
  byCountry: Record<string, number>;
  byRegion: Record<string, number>;
  byProfession: Record<string, number>;
  recent: AnalyticsEventRow[];
}

interface ClientAdRow {
  slot_id: string;
  country_code: string;
  home_country_code?: string;
  active_brand: string;
  ad_headline?: string;
  ad_description?: string;
  cta_url?: string;
  brand_logo_url?: string;
  product_image_url?: string;
  contract_term_years?: number;
  expires_at?: string;
}

interface CmsPageRow {
  slug: string;
  title: string;
  subtitle: string;
  hero_image_url: string;
  body_text: string;
  show_in_nav: boolean;
  is_published: boolean;
}

// Client-side image compressor (turns uploaded PNG/JPG into tiny ~25-45KB WebP Data URL—zero S3 setup!)
async function compressImageFile(file: File, maxWidth = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/webp", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminDashboardPage() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [bids, setBids] = useState<BidRow[]>([]);
  const [clients, setClients] = useState<ClientAdRow[]>([]);
  const [pages, setPages] = useState<CmsPageRow[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackRow[]>([]);
  const [report, setReport] = useState<AnalyticsReport>({
    totalEvents: 0,
    byEvent: {},
    byCountry: {},
    byRegion: {},
    byProfession: {},
    recent: [],
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Client Ad Studio State
  const [cSlotId, setCSlotId] = useState("bank");
  const [cCountry, setCCountry] = useState("KE");
  const [cBrand, setCBrand] = useState("");
  const [cHeadline, setCHeadline] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cUrl, setCUrl] = useState("");
  const [cLogoUrl, setCLogoUrl] = useState("");
  const [cProdImgUrl, setCProdImgUrl] = useState("");
  const [cYears, setCYears] = useState<1 | 3>(1);

  // Website Page CMS State
  const [pSlug, setPSlug] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pSubtitle, setPSubtitle] = useState("");
  const [pHeroImg, setPHeroImg] = useState("");
  const [pBody, setPBody] = useState("");
  const [pShowNav, setPShowNav] = useState(true);

  async function loadAll() {
    const [setRes, bidRes, cliRes, pgRes, fbRes, repRes] = await Promise.all([
      fetch("/api/admin/settings"),
      fetch("/api/bids"),
      fetch("/api/admin/clients"),
      fetch("/api/admin/pages"),
      fetch("/api/feedback"),
      fetch("/api/analytics"),
    ]);
    const [setData, bidData, cliData, pgData, fbData, repData] = await Promise.all([
      setRes.json(),
      bidRes.json(),
      cliRes.json(),
      pgRes.json(),
      fbRes.json(),
      repRes.json(),
    ]);
    if (setData.settings) setSettings(setData.settings);
    if (Array.isArray(bidData.bids)) setBids(bidData.bids);
    if (Array.isArray(cliData.clients)) setClients(cliData.clients);
    if (Array.isArray(pgData.pages)) setPages(pgData.pages);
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
    setMsg(res.ok ? "Site copy & Community Impact % saved live!" : data.error || "Failed to save.");
    setSaving(false);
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
        activeBrand: cBrand,
        adHeadline: cHeadline,
        adDescription: cDesc,
        ctaUrl: cUrl,
        brandLogoUrl: cLogoUrl,
        productImageUrl: cProdImgUrl,
        contractTermYears: cYears,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Client "${cBrand}" & uploaded visuals saved for ${cYears} Year(s) in ${cCountry}!`);
      loadAll();
    } else {
      setMsg(data.error || "Could not save client.");
    }
  }

  async function handleSavePage(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pin,
        action: "upsert",
        slug: pSlug,
        title: pTitle,
        subtitle: pSubtitle,
        heroImageUrl: pHeroImg,
        bodyText: pBody,
        showInNav: pShowNav,
        isPublished: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Page "/p/${data.page?.slug || pSlug}" published live!`);
      setPSlug("");
      setPTitle("");
      setPSubtitle("");
      setPHeroImg("");
      setPBody("");
      loadAll();
    } else {
      setMsg(data.error || "Could not save page.");
    }
  }

  async function handleDeletePage(slug: string) {
    const res = await fetch("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "delete", slug }),
    });
    if (res.ok) {
      setMsg(`Deleted page "/p/${slug}".`);
      loadAll();
    }
  }

  async function handleApproveBid(bidId: string) {
    const res = await fetch("/api/admin/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, action: "approve_bid", bidId }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Approved "${data.activatedBrand}" for ${data.slotId} (${data.countryCode})!`);
      loadAll();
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
        activeBrand: c.active_brand,
        adHeadline: c.ad_headline || "",
        adDescription: c.ad_description || "",
        ctaUrl: c.cta_url || "",
        brandLogoUrl: c.brand_logo_url || "",
        productImageUrl: c.product_image_url || "",
        contractTermYears: years,
        isActive: true,
      }),
    });
    if (res.ok) {
      setMsg(`Renewed "${c.active_brand}" for ${years} Year(s)!`);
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
      setMsg(`Removed "${c.active_brand}" — slot reverted to white-label Keyo Open Bid.`);
      loadAll();
    }
  }

  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">Full Website CMS &amp; Sponsor Studio</span>
          <h1 className="text-2xl font-black text-[#052017]">KEYO Admin Control Center</h1>
          <p className="text-xs text-slate-600">
            Enter your Admin PIN (default: <code>KEYO2026</code>) to upload client logos/product images, add/edit/delete website pages, adjust Community Impact %, and view live site activity.
          </p>
          <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Enter Admin PIN" className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          <button type="button" onClick={() => { if (pin.trim()) setUnlocked(true); }} className="w-full py-2.5 rounded-xl bg-[#052017] text-[#f3d27a] font-bold text-sm">
            Unlock Control Center
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">Full Website CMS, Client Asset Studio &amp; Live Activity</span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#052017]">KEYO Admin Dashboard</h1>
        </div>
        <button type="button" onClick={() => setUnlocked(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold">Lock Admin</button>
      </div>

      {msg && <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs font-bold text-amber-950">{msg}</div>}

      {/* SECTION 1: CLIENT AD & MATERIAL UPLOAD STUDIO */}
      <div className="bg-white rounded-2xl border-2 border-[#d4a23a]/40 p-6 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-black text-[#052017]">1. Client Ad Studio (Upload Brand Logos &amp; Product Images)</h2>
          <p className="text-xs text-slate-600">Uploading a client&apos;s logo &amp; product image automatically rebrands their entire sector in-game (Board Hub, Bank Desk, Deal Cards, Shields) for 1 or 3 years.</p>
        </div>

        <form onSubmit={handleSaveClientAd} className="grid md:grid-cols-12 gap-4 bg-[#f8f4ec] p-5 rounded-2xl border border-[#d4a23a]/30 text-xs">
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Sector Slot</label>
            <select value={cSlotId} onChange={(e) => setCSlotId(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm">
              {DEFAULT_SPONSOR_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.slotName}</option>)}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Geo-Fenced Scope</label>
            <select value={cCountry} onChange={(e) => setCCountry(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm">
              <option value="CONTINENTAL_EXCLUSIVE">Continental Exclusive (All 54 Lockout)</option>
              <option value="PAN_AFRICA">Pan-African Standard (Home + Open Countries)</option>
              {AFRICAN_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Contract Duration</label>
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
            <input type="text" value={cHeadline} onChange={(e) => setCHeadline(e.target.value)} placeholder="e.g. 0% Interest Mechanization" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Product / Website Link</label>
            <input type="url" value={cUrl} onChange={(e) => setCUrl(e.target.value)} placeholder="https://client-site.com" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>

          {/* Direct File Upload for Client Brand Logo & Product Image */}
          <div className="md:col-span-6 bg-white p-3 rounded-xl border space-y-1.5">
            <label className="font-bold text-[#052017] block">Upload Client Brand Logo (auto-compressed WebP)</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCLogoUrl(await compressImageFile(f, 256));
              }}
              className="text-xs w-full"
            />
            {cLogoUrl && <img src={cLogoUrl} alt="Logo preview" className="h-12 w-12 rounded-lg object-cover border mt-1" />}
          </div>
          <div className="md:col-span-6 bg-white p-3 rounded-xl border space-y-1.5">
            <label className="font-bold text-[#052017] block">Upload Product Image (appears on Deal Cards &amp; Bank Desk)</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setCProdImgUrl(await compressImageFile(f, 640));
              }}
              className="text-xs w-full"
            />
            {cProdImgUrl && <img src={cProdImgUrl} alt="Product preview" className="h-16 w-28 rounded-lg object-cover border mt-1" />}
          </div>

          <div className="md:col-span-9">
            <label className="font-bold text-slate-700">Ad Description</label>
            <input type="text" value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Real product offer displayed to players..." className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-3 flex items-end">
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#052017] text-[#f3d27a] font-extrabold text-xs">
              Save Client &amp; Assets
            </button>
          </div>
        </form>

        {/* Active Client Profiles + Per-Client Feedback Inbox */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.map((c) => {
            const clientFeedback = feedbackList.filter((f) => f.client_brand === c.active_brand || (f.slot_id === c.slot_id && f.country_code === c.country_code));
            return (
              <div key={`${c.slot_id}_${c.country_code}`} className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.brand_logo_url && <img src={c.brand_logo_url} alt={c.active_brand} className="w-8 h-8 rounded-lg object-cover border" />}
                    <span className="font-black text-sm text-[#052017]">{c.active_brand}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                    {c.contract_term_years || 1}-Yr
                  </span>
                </div>
                <div className="text-[11px] font-bold text-[#c2592c] uppercase">{c.slot_id} &bull; {c.country_code}</div>
                {c.product_image_url && <img src={c.product_image_url} alt="Product" className="w-full h-24 object-cover rounded-xl border" />}
                <p className="text-slate-600">{c.ad_description || "No description yet."}</p>
                <div className="rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30 p-2.5 space-y-1">
                  <div className="font-extrabold text-[10px] uppercase text-[#c2592c]">Player Feedback ({clientFeedback.length})</div>
                  {clientFeedback.slice(0, 3).map((f) => (
                    <div key={f.id} className="text-[11px] text-slate-700 border-t border-amber-900/10 pt-1">
                      <strong>{f.player_name} ({f.player_country}):</strong> &ldquo;{f.comment}&rdquo;
                    </div>
                  ))}
                  {clientFeedback.length === 0 && <div className="text-[10px] text-slate-500 italic">No feedback yet.</div>}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setCSlotId(c.slot_id); setCCountry(c.country_code); setCBrand(c.active_brand);
                      setCHeadline(c.ad_headline || ""); setCDesc(c.ad_description || ""); setCUrl(c.cta_url || "");
                      setCLogoUrl(c.brand_logo_url || ""); setCProdImgUrl(c.product_image_url || "");
                      setCYears(c.contract_term_years === 3 ? 3 : 1);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#052017] text-[#f3d27a] font-bold"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => handleRenewClient(c, 1)} className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold">+1 Yr</button>
                  <button type="button" onClick={() => handleRenewClient(c, 3)} className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold">+3 Yrs</button>
                  <button type="button" onClick={() => handleDeleteClient(c)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">Remove</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: FULL WEBSITE PAGE CMS (Add / Edit / Delete Pages & Upload Page Images) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-lg font-black text-[#052017]">2. Website Page Manager (Add, Edit &amp; Delete Pages)</h2>
          <p className="text-xs text-slate-600">Create new pages (like About Us, Tournaments, Courses, or Press) with custom text and banner images—they appear automatically in your Navbar at <code>/p/your-slug</code>.</p>
        </div>

        <form onSubmit={handleSavePage} className="grid md:grid-cols-12 gap-3 bg-slate-50 p-4 rounded-2xl border text-xs">
          <div className="md:col-span-3">
            <label className="font-bold text-slate-700">Page URL Slug</label>
            <input type="text" required value={pSlug} onChange={(e) => setPSlug(e.target.value)} placeholder="e.g. tournaments" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-4">
            <label className="font-bold text-slate-700">Page Title</label>
            <input type="text" required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="e.g. Pan-African Tournaments" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-5">
            <label className="font-bold text-slate-700">Subtitle</label>
            <input type="text" value={pSubtitle} onChange={(e) => setPSubtitle(e.target.value)} placeholder="Short intro tagline..." className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-12">
            <label className="font-bold text-slate-700">Page Banner Image (Upload)</label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPHeroImg(await compressImageFile(f, 900));
              }}
              className="mt-1 block text-xs"
            />
          </div>
          <div className="md:col-span-12">
            <label className="font-bold text-slate-700">Page Content</label>
            <textarea rows={4} required value={pBody} onChange={(e) => setPBody(e.target.value)} placeholder="Write the full content of this page..." className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-8 flex items-center gap-2">
            <input type="checkbox" id="navCheck" checked={pShowNav} onChange={(e) => setPShowNav(e.target.checked)} className="accent-[#052017]" />
            <label htmlFor="navCheck" className="font-bold text-slate-700">Show link automatically in top Navbar</label>
          </div>
          <div className="md:col-span-4">
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#052017] text-[#f3d27a] font-extrabold">Publish / Update Page</button>
          </div>
        </form>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {pages.map((pg) => (
            <div key={pg.slug} className="rounded-xl border p-3.5 space-y-2 bg-white">
              <div className="font-black text-sm text-[#052017]">{pg.title}</div>
              <div className="text-[11px] text-emerald-800 font-semibold">/p/{pg.slug}</div>
              <div className="flex gap-2 pt-1">
                <Link href={`/p/${pg.slug}`} target="_blank" className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold">View</Link>
                <button
                  type="button"
                  onClick={() => {
                    setPSlug(pg.slug); setPTitle(pg.title); setPSubtitle(pg.subtitle);
                    setPHeroImg(pg.hero_image_url); setPBody(pg.body_text); setPShowNav(pg.show_in_nav);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#052017] text-[#f3d27a] font-bold"
                >
                  Edit
                </button>
                <button type="button" onClick={() => handleDeletePage(pg.slug)} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: INCOMING BIDS & SITE SETTINGS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs">
          <h2 className="text-lg font-black text-[#052017]">3. Incoming Bids ({bids.length})</h2>
          {bids.slice(0, 8).map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border">
              <div>
                <div className="font-bold text-slate-900">{b.company_name} ({b.slot_id} • {b.country_code || "KE"})</div>
                <div className="text-slate-600">{formatMoney(b.bid_amount_kes)} &bull; {b.contract_term_years || 1} Yr</div>
              </div>
              <button type="button" onClick={() => handleApproveBid(b.id)} className="px-3 py-1.5 rounded-lg bg-[#052017] text-[#f3d27a] font-bold">Approve</button>
            </div>
          ))}
        </div>

        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-black text-[#052017]">4. Homepage Copy &amp; Impact %</h2>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">{saving ? "Saving..." : "Save"}</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>Site Name<input type="text" value={settings.site_title} onChange={(e) => setSettings({ ...settings, site_title: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
            <label>Community Impact %<input type="number" min={0} max={100} step={0.5} value={settings.community_impact_pct} onChange={(e) => setSettings({ ...settings, community_impact_pct: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-emerald-400 px-3 py-2 text-sm font-bold" /></label>
          </div>
          <label className="block">Hero Headline<input type="text" value={settings.hero_headline} onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
          <label className="block">Announcement Bar<input type="text" value={settings.announcement_text} onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></label>
        </form>
      </div>

      {/* SECTION 5: LIVE WEBSITE & GAME ACTIVITY FEED + CSV EXPORT */}
      <div className="bg-white rounded-2xl border-2 border-[#052017]/20 p-6 shadow-sm space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#052017]">5. Live Website &amp; Game Activity Monitor ({report.totalEvents} Events)</h2>
            <p className="text-slate-600">Real-time feed of page views, rooms started, and player choices—exportable for sponsors.</p>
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
              a.download = "keyo-website-activity-report.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] font-bold"
          >
            Export Activity CSV
          </button>
        </div>

        <div className="overflow-x-auto max-h-64 overflow-y-auto border rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="py-2 px-3">Time</th>
                <th className="py-2 px-3">Activity</th>
                <th className="py-2 px-3">Country / Region</th>
                <th className="py-2 px-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(report.recent || []).map((ev, i) => (
                <tr key={i}>
                  <td className="py-2 px-3 text-slate-500">{new Date(ev.created_at).toLocaleString()}</td>
                  <td className="py-2 px-3 font-bold text-[#052017]">{ev.event_type}</td>
                  <td className="py-2 px-3">{ev.country_code} ({ev.region})</td>
                  <td className="py-2 px-3 text-slate-600">{ev.metadata?.path || ev.profession_id || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
