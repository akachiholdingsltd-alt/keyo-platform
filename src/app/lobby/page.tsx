"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AFRICAN_COUNTRIES, getCountry } from "@/lib/game/africa_trade";
import { DREAMS, PROFESSIONS, formatMoney, type RoleCategory } from "@/lib/game/data";

export default function LobbyPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("Agri Investor");
  const [countryCode, setCountryCode] = useState("KE");
  const [professionId, setProfessionId] = useState(PROFESSIONS[0].id);
  const [dreamId, setDreamId] = useState(DREAMS[0].id);
  const [roleFilter, setRoleFilter] = useState<"all" | RoleCategory>("all");
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const selectedCountry = getCountry(countryCode);
  const visibleProfs =
    roleFilter === "all" ? PROFESSIONS : PROFESSIONS.filter((p) => p.cat === roleFilter);

  function drawRandom() {
    const rp = PROFESSIONS[Math.floor(Math.random() * PROFESSIONS.length)];
    const rd = DREAMS[Math.floor(Math.random() * DREAMS.length)];
    setProfessionId(rp.id);
    setDreamId(rd.id);
    setRoleFilter("all");
  }

  async function handleCreateRoom() {
    setCreating(true);
    setJoinError(null);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, countryCode, professionId, dreamId, maxPlayers: 6 }),
      });
      const data = await res.json();
      const code = data.roomCode || "SOLO01";
      router.push(
        `/play/${code}?country=${encodeURIComponent(countryCode)}&prof=${encodeURIComponent(professionId)}&dream=${encodeURIComponent(dreamId)}&name=${encodeURIComponent(displayName)}&seat=0`
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setJoinError(null);
    const res = await fetch("/api/rooms/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomCode: cleaned, displayName, countryCode, professionId, dreamId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setJoinError(data.error || "Could not join room.");
      return;
    }
    router.push(
      `/play/${cleaned}?country=${encodeURIComponent(countryCode)}&prof=${encodeURIComponent(professionId)}&dream=${encodeURIComponent(dreamId)}&name=${encodeURIComponent(displayName)}&seat=${data.seatIndex ?? 1}&pid=${encodeURIComponent(data.playerId || "")}`
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#c2592c]">
              KEYO 54-Country Pan-African Multiplayer Lobby
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#052017] mt-0.5">
              Pick Your Country, Career &amp; Launch a Room
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your Name"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-36"
            />
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              aria-label="Select African Country"
              className="rounded-xl border border-[#d4a23a] bg-[#f8f4ec] px-3 py-2 text-sm font-bold text-[#052017]"
            >
              {AFRICAN_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.currency} — {c.region})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={drawRandom}
              className="px-4 py-2 rounded-xl bg-[#d4a23a] hover:brightness-105 text-[#052017] font-bold text-sm transition"
            >
              Random Draw
            </button>
            <button
              type="button"
              disabled={creating}
              onClick={handleCreateRoom}
              className="px-5 py-2 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-bold text-sm transition"
            >
              {creating ? "Creating..." : "Create Room"}
            </button>
          </div>
        </div>

        {/* Selected Country Trade Profile Strip */}
        <div className="rounded-xl bg-[#052017] text-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-[#f3d27a] font-extrabold uppercase">{selectedCountry.name} ({selectedCountry.bloc})</span>
            <span className="text-emerald-200/80 ml-2">
              Air: {selectedCountry.airport} &bull; Sea: {selectedCountry.seaport}
            </span>
          </div>
          <div className="text-amber-200">
            <strong>Flagship Exports:</strong> {selectedCountry.exports.join(", ")}
          </div>
        </div>

        <form onSubmit={handleJoinRoom} className="flex flex-wrap items-center gap-2 bg-[#f8f4ec] p-3.5 rounded-xl border border-[#d4a23a]/30">
          <span className="text-xs font-bold text-slate-700">Join a friend&apos;s room (from any African country):</span>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="e.g. K4M9X2"
            maxLength={8}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase w-36 bg-white"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-[#c2592c] hover:brightness-110 text-white text-xs font-bold"
          >
            Join Room
          </button>
          {joinError && <span className="text-xs font-bold text-rose-700">{joinError}</span>}
        </form>

        <div className="flex flex-wrap gap-2">
          {[
            ["all", "All (20)"],
            ["production", "Farm Production (7)"],
            ["logistics", "Aggregation, Logistics & Trade (6)"],
            ["advisory", "Tech, Legal, Insurance & Marketing (7)"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRoleFilter(key as "all" | RoleCategory)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                roleFilter === key
                  ? "bg-[#052017] text-[#f3d27a]"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-96 overflow-y-auto pr-1">
          {visibleProfs.map((p) => {
            const active = p.id === professionId;
            const cf = p.salary - (p.taxes + p.baseExp + p.debtPay);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setProfessionId(p.id)}
                className={`text-left p-3.5 rounded-xl border transition ${
                  active
                    ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a]/50"
                    : "border-slate-200 bg-white hover:border-[#d4a23a]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-slate-900">{p.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#052017] text-[#f3d27a] text-[10px] font-black">
                    {p.code}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                  <div>Salary: <strong className="text-slate-900">{formatMoney(p.salary)}</strong></div>
                  <div>Cashflow: <strong className="text-emerald-800">{formatMoney(cf)}</strong></div>
                  <div>Savings: <strong className="text-slate-900">{formatMoney(p.savings)}</strong></div>
                  <div>Debt: <strong className="text-rose-700">{formatMoney(p.debtBal)}</strong></div>
                </div>
                <div className="mt-1.5 text-[10px] text-emerald-800 font-medium">{p.perk}</div>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-100">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700 mb-3">
            Select Your Outer-Track Dream
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DREAMS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDreamId(d.id)}
                className={`text-left p-3.5 rounded-xl border transition ${
                  dreamId === d.id
                    ? "border-[#c2592c] bg-amber-50 ring-2 ring-[#d4a23a]/50"
                    : "border-slate-200 bg-white hover:border-[#d4a23a]"
                }`}
              >
                <div className="font-extrabold text-sm text-slate-900">{d.name}</div>
                <div className="text-xs font-bold text-[#c2592c] mt-1">Target: {formatMoney(d.cost)}</div>
                <p className="text-[11px] text-slate-600 mt-1">{d.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
