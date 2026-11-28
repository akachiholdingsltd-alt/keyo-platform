"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import KeyoBoardCanvas from "@/components/KeyoBoardCanvas";
import {
  AFRICAN_COUNTRIES,
  MACRO_CYCLES,
  REALISM_CRISES,
  getCountry,
  resolveTradeCorridor,
  type RealismCrisis,
} from "@/lib/game/africa_trade";
import {
  BIG_DEALS,
  DOODADS,
  DREAMS,
  FAST_TRACK_DEALS,
  MARKET_CARDS,
  PROFESSIONS,
  SMALL_DEALS,
  formatMoney,
  type DealCard,
} from "@/lib/game/data";
import {
  FAST_TRACK_WIN_INCREMENT,
  applyRoll,
  buyDealWithOptionalLoan,
  computeFinances,
  createPlayerState,
  evaluateProgression,
  type PlayerState,
} from "@/lib/game/engine";
import { createClient } from "@/lib/supabase/client";

type ActiveModal =
  | null
  | { kind: "opportunity_choice" }
  | { kind: "deal"; deal: DealCard }
  | { kind: "crisis"; crisis: RealismCrisis; nextState: PlayerState }
  | { kind: "info"; title: string; body: string; actionLabel?: string; onConfirm?: () => void };

interface ChatMsg {
  id: string;
  sender_name: string;
  message: string;
}

export default function PlayRoomPage() {
  const params = useParams<{ roomCode: string }>();
  const search = useSearchParams();
  const roomCode = (params?.roomCode || "SOLO01").toUpperCase();
  const mySeat = Number(search.get("seat") || "0");
  const myCountryCode = (search.get("country") || "KE").toUpperCase();
  const myCountry = getCountry(myCountryCode);

  const initialPlayer = useMemo(() => {
    const profId = search.get("prof") || PROFESSIONS[0].id;
    const dreamId = search.get("dream") || DREAMS[0].id;
    const name = search.get("name") || "Agri Investor";
    return createPlayerState("local_p1", name, profId, dreamId);
  }, [search]);

  const [players, setPlayers] = useState<PlayerState[]>([initialPlayer]);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [bankBrand, setBankBrand] = useState("Keyo Bank");
  const [sectorBrands, setSectorBrands] = useState<Record<string, string>>({ bank: "Keyo Bank", insurance: "Keyo Shield Insurance", agrovet: "Keyo Certified Inputs", coldchain: "Keyo Cold-Chain", legal: "Keyo Agri-Legal", marketing: "Keyo Export Desk" });
  const [turn, setTurn] = useState(1);
  const [lastDice, setLastDice] = useState<string>("—");
  const [agronomistPlan, setAgronomistPlan] = useState(false);
  const [coopMember, setCoopMember] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    `Entered Room ${roomCode} representing ${myCountry.name} (${myCountry.bloc}).`,
  ]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [bankOpen, setBankOpen] = useState(false);

  // AfCFTA 54-Country Cross-Border Trade Desk Modal State
  const [tradeOpen, setTradeOpen] = useState(false);
  const [destCode, setDestCode] = useState(myCountryCode === "KE" ? "GH" : "KE");
  const [selectedExport, setSelectedExport] = useState(myCountry.exports[0] || "Processed Tea");
  const [selectedMode, setSelectedMode] = useState<"air" | "sea" | "road">("air");
  const [usePapss, setUsePapss] = useState(true);

  // Ephemeral Realtime Broadcast Chat (Zero DB storage bloat!)
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [copied, setCopied] = useState(false);
  const broadcastRef = useRef<ReturnType<NonNullable<ReturnType<typeof createClient>>["channel"]> | null>(null);

  const myPlayer = players[mySeat] || players[0];
  const isMyTurn = players.length <= 1 || currentTurnIndex % players.length === mySeat;
  const activeMacro = MACRO_CYCLES[Math.floor((turn - 1) / 4) % MACRO_CYCLES.length];
  const corridor = useMemo(() => resolveTradeCorridor(myCountryCode, destCode), [myCountryCode, destCode]);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    fetch(`/api/geo-sponsors?country=${encodeURIComponent(myCountryCode)}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.slots)) {
          const map: Record<string, string> = {};
          for (const sl of d.slots) {
            map[sl.id] = sl.isSponsored ? sl.activeBrand : `${sl.defaultBrand} (Open Bid)`;
          }
          setSectorBrands((prev) => ({ ...prev, ...map }));
          const bankSlot = d.slots.find((x: { id: string; activeBrand: string }) => x.id === "bank");
          if (bankSlot?.activeBrand) setBankBrand(bankSlot.activeBrand);
        }
      })
      .catch(() => {});

    const channel = supabase
      .channel(`keyo_broadcast:${roomCode}`, { config: { broadcast: { self: true } } })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        if (payload?.message) {
          setChatMsgs((prev) => [...prev.slice(-40), payload as ChatMsg]);
        }
      })
      .subscribe();

    broadcastRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      broadcastRef.current = null;
    };
  }, [roomCode]);

  const prof = PROFESSIONS.find((p) => p.id === myPlayer.professionId) ?? PROFESSIONS[0];
  const dream = DREAMS.find((d) => d.id === myPlayer.dreamId) ?? DREAMS[0];
  const baseFin = computeFinances(myPlayer);

  // Apply live Season & Macro multiplier to passive income + extra shields
  const macroAdjustedPassive = myPlayer.assets.reduce((sum, a) => {
    const mult = activeMacro.cashflowMultiplier(a.assetType, myPlayer.insured, coopMember);
    return sum + Math.round(a.cashflow * mult);
  }, 0);
  const extraShieldCost = (agronomistPlan ? 3500 : 0) + (coopMember ? 3000 : 0);
  const totalExpenses = baseFin.totalExpenses + extraShieldCost;
  const totalIncome = myPlayer.salary + macroAdjustedPassive;
  const monthlyCashFlow = totalIncome - totalExpenses;

  function pushLog(msg: string) {
    setLogs((prev) => [`T${turn}: ${msg}`, ...prev].slice(0, 35));
  }

  function commitPlayer(updated: PlayerState, advanceTurn = false) {
    const prog = evaluateProgression(updated);
    setPlayers((prev) => prev.map((p, idx) => (idx === mySeat ? prog.next : p)));
    if (advanceTurn) {
      setCurrentTurnIndex((i) => (i + 1) % Math.max(1, players.length));
    }
    if (prog.promotedToFastTrack) {
      pushLog(`ESCAPED SUBSISTENCE TRAP! Entered Agri-Tycoon Fast Track with ${formatMoney(prog.next.ftBaseIncome)} KEYO Day income.`);
    } else if (prog.wonByCashflow) {
      pushLog(`VICTORY! Added +${formatMoney(prog.next.ftAddedIncome)} Fast Track cash flow!`);
    }
  }

  function handleRoll(diceCount: 1 | 2) {
    if (myPlayer.isWinner || modal || !isMyTurn) return;
    const res = applyRoll(myPlayer, diceCount);
    setLastDice(
      res.dice.length === 2
        ? `${res.dice[0]} + ${res.dice[1]} = ${res.dice[0] + res.dice[1]}`
        : `Rolled ${res.dice[0]}`
    );
    setTurn((t) => t + 1);
    if (res.passedPayday) {
      const adjustedPay = myPlayer.track === "outer" ? myPlayer.ftBaseIncome + myPlayer.ftAddedIncome : monthlyCashFlow;
      res.next.cash = myPlayer.cash + adjustedPay;
      pushLog(`${myPlayer.track === "outer" ? "KEYO Harvest Day" : "Harvest Payday"} (${activeMacro.seasonLabel}): +${formatMoney(adjustedPay)}`);
    }

    const sp = res.landedSpace;
    const needsModal = ["opportunity", "doodad", "market", "downsized", "audit", "baby", "ft_deal", "ft_dream"].includes(sp.type);
    commitPlayer(res.next, !needsModal);

    if (sp.type === "opportunity") {
      setModal({ kind: "opportunity_choice" });
    } else if (sp.type === "downsized" || sp.type === "audit") {
      const crisis = REALISM_CRISES[Math.floor(Math.random() * REALISM_CRISES.length)];
      setModal({ kind: "crisis", crisis, nextState: res.next });
    } else if (sp.type === "doodad") {
      const dd = DOODADS[Math.floor(Math.random() * DOODADS.length)];
      setModal({
        kind: "info",
        title: `Doodad: ${dd.title}`,
        body: `${dd.desc} Mandatory cost: ${formatMoney(dd.cost)}.`,
        actionLabel: `Pay ${formatMoney(dd.cost)}`,
        onConfirm: () => {
          commitPlayer({ ...res.next, cash: res.next.cash - dd.cost }, true);
          pushLog(`Doodad (${dd.title}): -${formatMoney(dd.cost)}`);
        },
      });
    } else if (sp.type === "market") {
      const mc = MARKET_CARDS[Math.floor(Math.random() * MARKET_CARDS.length)];
      if (mc.type === "shock" && mc.amount) {
        const hit = res.next.insured ? Math.round(mc.amount * 0.25) : mc.amount;
        setModal({
          kind: "info",
          title: `Market Shock: ${mc.title}`,
          body: `${mc.desc} ${res.next.insured ? `Agri-Insurance reduced cost to ${formatMoney(hit)}.` : `Cost: ${formatMoney(hit)}.`}`,
          actionLabel: `Pay ${formatMoney(hit)}`,
          onConfirm: () => {
            commitPlayer({ ...res.next, cash: res.next.cash - hit }, true);
            pushLog(`${mc.title}: -${formatMoney(hit)}`);
          },
        });
      } else if (mc.type === "dividend" && mc.amount) {
        setModal({
          kind: "info",
          title: mc.title,
          body: `${mc.desc} Bonus: +${formatMoney(mc.amount)}.`,
          actionLabel: "Collect Bonus",
          onConfirm: () => {
            commitPlayer({ ...res.next, cash: res.next.cash + (mc.amount || 0) }, true);
            pushLog(`${mc.title}: +${formatMoney(mc.amount || 0)}`);
          },
        });
      } else {
        const match = res.next.assets.find((a) => a.assetType === mc.target);
        const sale = match && mc.multiplier ? Math.round(match.cost * mc.multiplier) : 0;
        setModal({
          kind: "info",
          title: mc.title,
          body: match ? `${mc.desc} Sell "${match.title}" for ${formatMoney(sale)}?` : `${mc.desc} (No matching asset held right now.)`,
          actionLabel: match ? `Sell for ${formatMoney(sale)}` : "Continue",
          onConfirm: () => {
            if (match) {
              commitPlayer({ ...res.next, cash: res.next.cash + sale, assets: res.next.assets.filter((a) => a.id !== match.id) }, true);
              pushLog(`Sold ${match.title} for ${formatMoney(sale)}!`);
            } else {
              commitPlayer(res.next, true);
            }
          },
        });
      }
    } else if (sp.type === "baby") {
      setModal({
        kind: "info",
        title: "New Family Addition!",
        body: `Monthly household expenses increase by +${formatMoney(res.next.childCost)}/mo.`,
        actionLabel: "Update Budget",
        onConfirm: () => {
          commitPlayer({ ...res.next, children: res.next.children + 1 }, true);
          pushLog(`New family addition (+${formatMoney(res.next.childCost)}/mo).`);
        },
      });
    } else if (sp.type === "ft_deal") {
      const fd = FAST_TRACK_DEALS[Math.floor(Math.random() * FAST_TRACK_DEALS.length)];
      const canBuy = res.next.cash >= fd.cost;
      setModal({
        kind: "info",
        title: `Fast Track Deal: ${fd.title}`,
        body: `${fd.desc} Cost: ${formatMoney(fd.cost)} | Fast Track Flow: +${formatMoney(fd.cashflow)}.`,
        actionLabel: canBuy ? `Invest ${formatMoney(fd.cost)}` : "Continue",
        onConfirm: () => {
          if (canBuy) {
            commitPlayer({ ...res.next, cash: res.next.cash - fd.cost, ftAddedIncome: res.next.ftAddedIncome + fd.cashflow }, true);
            pushLog(`Fast Track Deal: ${fd.title} (+${formatMoney(fd.cashflow)} flow).`);
          } else {
            commitPlayer(res.next, true);
          }
        },
      });
    } else if (sp.type === "ft_dream") {
      const canWin = sp.dreamId === dream.id && res.next.cash >= dream.cost;
      setModal({
        kind: "info",
        title: canWin ? `Your Dream: ${dream.name}` : "Outer Track Dream Tile",
        body: canWin ? `You landed on your Dream with enough capital (${formatMoney(dream.cost)})!` : "Keep building capital to claim your Dream!",
        actionLabel: canWin ? "Buy Dream & WIN KEYO!" : "Continue",
        onConfirm: () => {
          if (canWin) {
            commitPlayer({ ...res.next, cash: res.next.cash - dream.cost, isWinner: true }, true);
            pushLog(`VICTORY! Purchased Dream: ${dream.name}!`);
          } else {
            commitPlayer(res.next, true);
          }
        },
      });
    }
  }

  function executeAfCftaTrade() {
    const opt = corridor.options.find((o) => o.mode === selectedMode);
    if (!opt || !opt.available) return;
    if (myPlayer.cash < opt.freightCostKes) {
      pushLog(`Need ${formatMoney(opt.freightCostKes)} to dispatch ${selectedExport} via ${opt.label}.`);
      return;
    }
    const grossSale = Math.round(opt.freightCostKes * (myPlayer.legalRetainer ? 1.85 : 1.55));
    const settlementFee = usePapss ? Math.round(grossSale * 0.01) : Math.round(grossSale * 0.05);
    const netProfit = grossSale - opt.freightCostKes - settlementFee;
    commitPlayer({ ...myPlayer, cash: myPlayer.cash + netProfit });
    pushLog(
      `AfCFTA Export (${myCountry.code}→${corridor.dest.code}): Shipped ${selectedExport} via ${opt.mode.toUpperCase()} (${usePapss ? "PAPSS" : "USD Wire"}), net +${formatMoney(netProfit)}!`
    );
    setTradeOpen(false);
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    const msg: ChatMsg = { id: `m_${Date.now()}`, sender_name: `${myPlayer.displayName} (${myCountry.code})`, message: text };
    if (broadcastRef.current) {
      broadcastRef.current.send({ type: "broadcast", event: "chat", payload: msg });
    } else {
      setChatMsgs((prev) => [...prev, msg]);
    }
  }

  function copyInviteCode() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`Join my KEYO Pan-African Game! Room Code: ${roomCode} at ${window.location.origin}/lobby`).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function borrowFromBank(amount: number) {
    if (myPlayer.track === "outer") return;
    commitPlayer({
      ...myPlayer,
      cash: myPlayer.cash + amount,
      liabilities: [...myPlayer.liabilities, { id: `bank_${Date.now()}`, name: `${bankBrand} Agri Loan`, balance: amount, monthly: Math.round(amount * 0.1) }],
    });
    pushLog(`Borrowed ${formatMoney(amount)} from ${bankBrand}.`);
  }

  function repayLiability(id: string) {
    const liab = myPlayer.liabilities.find((l) => l.id === id);
    if (!liab || myPlayer.cash < liab.balance) return;
    commitPlayer({ ...myPlayer, cash: myPlayer.cash - liab.balance, liabilities: myPlayer.liabilities.filter((l) => l.id !== id) });
    pushLog(`Paid off ${liab.name} (${formatMoney(liab.balance)}).`);
  }

  const pct =
    myPlayer.track === "inner"
      ? Math.min(100, Math.round((macroAdjustedPassive / Math.max(1, totalExpenses)) * 100))
      : Math.min(100, Math.round((myPlayer.ftAddedIncome / FAST_TRACK_WIN_INCREMENT) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      {/* Top HUD */}
      <div className="bg-[#052017] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-[#d4a23a]/35">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-lg">{myPlayer.displayName} — {prof.name}</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#d4a23a] text-[#052017]">
              {myCountry.name} ({myCountry.currency})
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/15">Room {roomCode}</span>
            <button type="button" onClick={copyInviteCode} className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c2592c] hover:brightness-110">
              {copied ? "Copied!" : "Copy Invite"}
            </button>
          </div>
          <div className="text-xs text-emerald-200 mt-0.5">
            Dream: <strong>{dream.name}</strong> &bull; Turn {turn}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setTradeOpen(true)} className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white text-xs font-extrabold shadow">
            AfCFTA Trade Desk (54 Countries)
          </button>
          <button type="button" onClick={() => setBankOpen(true)} className="px-3.5 py-2 rounded-xl bg-[#0b3b2c] border border-[#d4a23a]/40 text-[#f3d27a] text-xs font-bold">
            {bankBrand} Desk
          </button>
        </div>
      </div>

      {/* Live Season & Macro World Ticker */}
      <div className="bg-amber-50 border border-[#d4a23a]/50 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-[#c2592c] text-white font-extrabold uppercase text-[10px]">
            {activeMacro.seasonLabel}
          </span>
          <strong className="text-[#052017]">{activeMacro.title}:</strong>
          <span className="text-slate-700">{activeMacro.summary}</span>
        </div>
        <div className="flex gap-3 font-bold text-[#052017]">
          <span>Fuel: {activeMacro.fuelIndex}</span>
          <span>Inputs: {activeMacro.inputIndex}</span>
        </div>
      </div>

      {/* 4 Value-Chain Shields Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-extrabold uppercase text-slate-500 mr-1">Value-Chain Shields:</span>
        <button
          type="button"
          onClick={() => commitPlayer({ ...myPlayer, insured: myPlayer.professionId === "insurer" ? true : !myPlayer.insured })}
          className={`px-3 py-1.5 rounded-xl font-bold border ${myPlayer.insured ? "bg-emerald-900 text-white border-emerald-900" : "bg-slate-50 text-slate-700 border-slate-200"}`}
        >
          {sectorBrands.insurance}: {myPlayer.insured ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={() => commitPlayer({ ...myPlayer, legalRetainer: myPlayer.professionId === "lawyer" ? true : !myPlayer.legalRetainer })}
          className={`px-3 py-1.5 rounded-xl font-bold border ${myPlayer.legalRetainer ? "bg-emerald-900 text-white border-emerald-900" : "bg-slate-50 text-slate-700 border-slate-200"}`}
        >
          {sectorBrands.legal}: {myPlayer.legalRetainer ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={() => setAgronomistPlan((v) => !v)}
          className={`px-3 py-1.5 rounded-xl font-bold border ${agronomistPlan ? "bg-emerald-900 text-white border-emerald-900" : "bg-slate-50 text-slate-700 border-slate-200"}`}
        >
          {sectorBrands.agrovet}: {agronomistPlan ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={() => setCoopMember((v) => !v)}
          className={`px-3 py-1.5 rounded-xl font-bold border ${coopMember ? "bg-emerald-900 text-white border-emerald-900" : "bg-slate-50 text-slate-700 border-slate-200"}`}
        >
          Cooperative / SACCO: {coopMember ? "ON" : "OFF"}
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <KeyoBoardCanvas players={players} activePlayerId={myPlayer.id} bankBrand={bankBrand} />
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <div className="font-bold text-slate-900 text-sm">Last Roll: {lastDice}</div>
                <div>{isMyTurn ? "Roll to move along the African value chain." : "Waiting for opponent turn..."}</div>
              </div>
              <button
                type="button"
                disabled={myPlayer.isWinner || Boolean(modal) || !isMyTurn}
                onClick={() => handleRoll(myPlayer.track === "outer" ? 2 : 1)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white font-extrabold text-sm disabled:opacity-50"
              >
                {myPlayer.track === "outer" ? "Roll 2 Dice (Fast Track)" : "Roll Dice"}
              </button>
            </div>
          </div>

          {/* Tabletop Card Deck Stacks (Monopoly / CASHFLOW Feel) */}
          <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
            <div className="rounded-xl bg-emerald-800 text-white p-2.5 border-2 border-[#f3d27a] shadow">
              <div className="text-base">🌱</div>
              <div className="font-black uppercase mt-0.5">Small Deals</div>
              <div className="text-emerald-200">28 Cards</div>
            </div>
            <div className="rounded-xl bg-amber-600 text-white p-2.5 border-2 border-[#f3d27a] shadow">
              <div className="text-base">🚜</div>
              <div className="font-black uppercase mt-0.5">Big Deals</div>
              <div className="text-amber-100">22 Cards</div>
            </div>
            <div className="rounded-xl bg-sky-700 text-white p-2.5 border-2 border-[#f3d27a] shadow">
              <div className="text-base">🌍</div>
              <div className="font-black uppercase mt-0.5">Market</div>
              <div className="text-sky-100">18 Cards</div>
            </div>
            <div className="rounded-xl bg-[#c2592c] text-white p-2.5 border-2 border-[#f3d27a] shadow">
              <div className="text-base">⚡</div>
              <div className="font-black uppercase mt-0.5">Field Crises</div>
              <div className="text-orange-100">Live Choices</div>
            </div>
            <div className="rounded-xl bg-rose-600 text-white p-2.5 border-2 border-[#f3d27a] shadow">
              <div className="text-base">😅</div>
              <div className="font-black uppercase mt-0.5">Doodads</div>
              <div className="text-rose-100">12 Cards</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h2 className="text-xs font-extrabold uppercase text-slate-500 mb-2">Activity Log</h2>
            <div className="space-y-1 max-h-36 overflow-y-auto text-xs text-slate-700">
              {logs.map((l, i) => (
                <div key={i} className="py-0.5 border-b border-slate-50">{l}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-slate-500">Cash on Hand</div>
                <div className="text-2xl font-black text-[#052017]">{formatMoney(myPlayer.cash)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-slate-500">Monthly Cash Flow</div>
                <div className="text-xl font-black text-[#c2592c]">
                  {formatMoney(myPlayer.track === "outer" ? myPlayer.ftBaseIncome + myPlayer.ftAddedIncome : monthlyCashFlow)}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>{myPlayer.track === "inner" ? "Escape Progress (Passive > Expenses)" : "Fast Track Progress"}</span>
                <span className="font-bold text-emerald-800">{pct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#0b3b2c] via-[#d4a23a] to-[#c2592c]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Income Statement (Macro-Adjusted)</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-emerald-50">Salary: <strong>{formatMoney(myPlayer.salary)}</strong></div>
              <div className="p-2.5 rounded-xl bg-amber-50">Passive: <strong>{formatMoney(macroAdjustedPassive)}</strong></div>
              <div className="p-2.5 rounded-xl bg-slate-50">Total Inc: <strong>{formatMoney(totalIncome)}</strong></div>
              <div className="p-2.5 rounded-xl bg-rose-50">Total Exp: <strong className="text-rose-800">{formatMoney(totalExpenses)}</strong></div>
            </div>
          </div>

          {/* Ephemeral Realtime Broadcast Chat */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Live Room Chat (Zero-DB Broadcast)</h2>
            <div className="space-y-1.5 max-h-36 overflow-y-auto bg-slate-50 rounded-xl p-2.5">
              {chatMsgs.length === 0 ? (
                <div className="text-slate-400 italic">Negotiate AfCFTA trades with players across Africa...</div>
              ) : (
                chatMsgs.map((m) => (
                  <div key={m.id}>
                    <strong className="text-[#052017]">{m.sender_name}:</strong> {m.message}
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Message room..." className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
              <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">Send</button>
            </form>
          </div>
        </div>
      </div>

      {/* Choice-Based Crisis / Deal / Info Modals */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            {modal.kind === "crisis" && (
              <>
                <div className="bg-[#c2592c] text-white px-5 py-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">{modal.crisis.category}</div>
                  <div className="font-black text-base">{modal.crisis.title}</div>
                </div>
                <div className="p-5 space-y-3 text-sm text-slate-700">
                  <p>{modal.crisis.description(myCountry)}</p>
                  <div className="space-y-2">
                    {modal.crisis.choices.map((ch, idx) => {
                      const hasShield =
                        !ch.shieldRequired ||
                        (ch.shieldRequired === "insured" && myPlayer.insured) ||
                        (ch.shieldRequired === "legal" && myPlayer.legalRetainer) ||
                        (ch.shieldRequired === "agronomist" && agronomistPlan) ||
                        (ch.shieldRequired === "coop" && coopMember);
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!hasShield}
                          onClick={() => {
                            commitPlayer({ ...modal.nextState, cash: modal.nextState.cash - ch.costKes }, true);
                            pushLog(`${modal.crisis.title}: ${ch.outcomeNote} (-${formatMoney(ch.costKes)})`);
                            setModal(null);
                          }}
                          className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                            hasShield
                              ? "border-[#052017] bg-[#f8f4ec] hover:bg-emerald-50"
                              : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          <div className="font-extrabold flex justify-between">
                            <span>{ch.label}</span>
                            <span>{ch.costKes === 0 ? "FREE" : `-${formatMoney(ch.costKes)}`}</span>
                          </div>
                          <div className="text-[11px] mt-0.5">
                            {hasShield ? ch.outcomeNote : `Requires active "${ch.shieldRequired}" shield in the top bar.`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {modal.kind === "opportunity_choice" && (
              <>
                <div className="bg-[#052017] text-white px-5 py-4 font-black">Choose Deal Deck (50 Deals)</div>
                <div className="p-5 text-sm text-slate-700 space-y-2">
                  <p>Pick a Small Deal (28 options) or Big Deal (22 options).</p>
                  <p className="text-xs text-slate-500">Cash on hand: <strong>{formatMoney(myPlayer.cash)}</strong></p>
                </div>
                <div className="px-5 py-3 bg-slate-50 flex justify-end gap-2">
                  <button type="button" onClick={() => setModal({ kind: "deal", deal: SMALL_DEALS[Math.floor(Math.random() * SMALL_DEALS.length)] })} className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] text-xs font-bold">Small Deal</button>
                  <button type="button" onClick={() => setModal({ kind: "deal", deal: BIG_DEALS[Math.floor(Math.random() * BIG_DEALS.length)] })} className="px-4 py-2 rounded-xl bg-[#c2592c] text-white text-xs font-extrabold">Big Deal</button>
                </div>
              </>
            )}

            {modal.kind === "deal" && (
              <>
                <div className="bg-[#052017] text-white px-5 py-4">
                  <div className="text-[11px] text-[#f3d27a] font-bold uppercase">{modal.deal.partner}</div>
                  <div className="font-black text-base">{modal.deal.title}</div>
                </div>
                <div className="p-5 text-sm text-slate-700 space-y-3">
                  <p>{modal.deal.desc}</p>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-slate-100">Cost: <strong>{formatMoney(modal.deal.cost)}</strong></div>
                    <div className="p-2 rounded-lg bg-amber-50">Down: <strong>{formatMoney(modal.deal.down)}</strong></div>
                    <div className="p-2 rounded-lg bg-emerald-50">Flow: <strong>+{formatMoney(modal.deal.cashflow)}/mo</strong></div>
                  </div>
                </div>
                <div className="px-5 py-3 bg-slate-50 flex justify-end gap-2">
                  <button type="button" onClick={() => { commitPlayer(myPlayer, true); setModal(null); }} className="px-4 py-2 rounded-xl bg-slate-200 text-xs font-bold">Pass</button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = buyDealWithOptionalLoan(myPlayer, modal.deal, bankBrand);
                      commitPlayer(next, true);
                      pushLog(`Acquired ${modal.deal.title} (+${formatMoney(modal.deal.cashflow)}/mo).`);
                      setModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] text-xs font-bold"
                  >
                    {myPlayer.cash >= modal.deal.down ? "Buy Deal" : `${bankBrand} Finance & Buy`}
                  </button>
                </div>
              </>
            )}

            {modal.kind === "info" && (
              <>
                <div className="bg-[#052017] text-white px-5 py-4 font-black">{modal.title}</div>
                <div className="p-5 text-sm text-slate-700">{modal.body}</div>
                <div className="px-5 py-3 bg-slate-50 flex justify-end gap-2">
                  <button type="button" onClick={() => { if (modal.onConfirm) modal.onConfirm(); setModal(null); }} className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] text-xs font-bold">
                    {modal.actionLabel || "Continue"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* AfCFTA 54-Country Cross-Border Trade & Logistics Desk Modal */}
      {tradeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl my-6">
            <div className="bg-[#052017] text-white px-6 py-4 flex justify-between items-center">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#f3d27a]">Zero-Fiction Intra-African Commerce</div>
                <h3 className="font-black text-lg">AfCFTA Cross-Border Trade &amp; Logistics Desk</h3>
              </div>
              <button type="button" onClick={() => setTradeOpen(false)} className="text-xl font-bold text-amber-300">&times;</button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Origin Country &amp; Export</label>
                  <div className="p-2.5 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/40 font-bold text-[#052017]">
                    {myCountry.name} ({myCountry.currency})
                  </div>
                  <select
                    value={selectedExport}
                    onChange={(e) => setSelectedExport(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
                  >
                    {myCountry.exports.map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Destination African Country (53 Partners)</label>
                  <select
                    value={destCode}
                    onChange={(e) => setDestCode(e.target.value)}
                    className="w-full rounded-xl border border-[#d4a23a] px-3 py-2.5 text-xs font-bold bg-white"
                  >
                    {AFRICAN_COUNTRIES.filter((c) => c.code !== myCountryCode).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.region} — {c.currency})
                      </option>
                    ))}
                  </select>
                  <div className="mt-2 text-[11px] text-emerald-900 font-medium">
                    <strong>Tariff:</strong> {corridor.tariffFramework}
                  </div>
                </div>
              </div>

              {/* Verified Logistics Modes */}
              <div className="space-y-2">
                <div className="font-extrabold uppercase text-slate-500">Select Legally &amp; Physically Viable Logistics Mode</div>
                <div className="grid sm:grid-cols-3 gap-2">
                  {corridor.options.map((opt) => (
                    <button
                      key={opt.mode}
                      type="button"
                      disabled={!opt.available}
                      onClick={() => setSelectedMode(opt.mode)}
                      className={`text-left p-3 rounded-xl border transition ${
                        !opt.available
                          ? "border-rose-200 bg-rose-50/60 text-slate-500 cursor-not-allowed"
                          : selectedMode === opt.mode
                          ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a]"
                          : "border-slate-200 bg-white hover:border-[#d4a23a]"
                      }`}
                    >
                      <div className="font-extrabold text-[#052017]">{opt.label}</div>
                      <div className="text-[11px] text-slate-600 mt-1">{opt.route}</div>
                      <div className="text-[10px] font-semibold text-emerald-800 mt-1">{opt.realTransitNote}</div>
                      {opt.available ? (
                        <div className="text-xs font-black text-[#c2592c] mt-1.5">Freight: {formatMoney(opt.freightCostKes)}</div>
                      ) : (
                        <div className="text-[10px] text-rose-700 font-semibold mt-1">{opt.reasonIfUnavailable}</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Real Statutory Compliance Checklist */}
              <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <div className="font-extrabold text-[#052017] mb-1">Export Requirements ({corridor.origin.name})</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {corridor.exportDocs.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="font-extrabold text-[#052017] mb-1">Import Requirements ({corridor.dest.name})</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                    {corridor.importDocs.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </div>
              </div>

              {/* PAPSS vs USD Settlement */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 font-bold text-[#052017] cursor-pointer">
                  <input type="checkbox" checked={usePapss} onChange={(e) => setUsePapss(e.target.checked)} className="accent-[#052017]" />
                  <span>Settle via PAPSS Local-Currency Rail (1% fee vs 5% USD Wire)</span>
                </label>
                <button
                  type="button"
                  onClick={executeAfCftaTrade}
                  className="px-5 py-2.5 rounded-xl bg-[#052017] hover:bg-[#0b3b2c] text-[#f3d27a] font-extrabold text-xs"
                >
                  Dispatch AfCFTA Consignment &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bank Desk Modal */}
      {bankOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-[#052017] text-white px-5 py-4 flex justify-between items-center">
              <div>
                <div className="text-[11px] uppercase font-bold text-[#f3d27a]">Active Banking Slot</div>
                <div className="font-black text-base">{bankBrand} Agribusiness Desk</div>
              </div>
              <button type="button" onClick={() => setBankOpen(false)} className="text-lg font-bold">&times;</button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => borrowFromBank(50000)} className="p-3 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">
                  Borrow KES 50,000 (+5k/mo)
                </button>
                <button type="button" onClick={() => borrowFromBank(200000)} className="p-3 rounded-xl bg-[#c2592c] text-white font-extrabold">
                  Borrow KES 200,000 (+20k/mo)
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="font-bold uppercase text-slate-500">Repay Liabilities</div>
                {myPlayer.liabilities.map((l) => (
                  <div key={l.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border">
                    <div>
                      <div className="font-bold">{l.name}</div>
                      <div className="text-slate-500">{formatMoney(l.balance)} &bull; {formatMoney(l.monthly)}/mo</div>
                    </div>
                    <button
                      type="button"
                      disabled={myPlayer.cash < l.balance}
                      onClick={() => repayLiability(l.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#052017] text-[#f3d27a] font-bold disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      Pay Off
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
