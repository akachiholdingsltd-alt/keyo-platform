"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import KeyoBoardCanvas from "@/components/KeyoBoardCanvas";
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
  | { kind: "info"; title: string; body: string; actionLabel?: string; onConfirm?: () => void };

export default function PlayRoomPage() {
  const params = useParams<{ roomCode: string }>();
  const search = useSearchParams();
  const roomCode = (params?.roomCode || "SOLO01").toUpperCase();

  const initialPlayer = useMemo(() => {
    const profId = search.get("prof") || PROFESSIONS[0].id;
    const dreamId = search.get("dream") || DREAMS[0].id;
    const name = search.get("name") || "Agri Investor";
    return createPlayerState("local_p1", name, profId, dreamId);
  }, [search]);

  const [player, setPlayer] = useState<PlayerState>(initialPlayer);
  const [bankBrand, setBankBrand] = useState("Keyo Bank");
  const [turn, setTurn] = useState(1);
  const [lastDice, setLastDice] = useState<string>("—");
  const [logs, setLogs] = useState<string[]>([
    `Entered room ${roomCode}. Build passive income above total expenses to reach the Agri-Tycoon Fast Track.`,
  ]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [bankOpen, setBankOpen] = useState(false);

  // Subscribe to Supabase Realtime if configured
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    supabase
      .from("sponsor_slots")
      .select("active_brand, default_brand")
      .eq("id", "bank")
      .maybeSingle()
      .then(({ data }) => {
        if (data) setBankBrand(data.active_brand || data.default_brand || "Keyo Bank");
      });

    const channel = supabase
      .channel(`room:${roomCode}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_players" }, () => {
        // Multi-seat state updates automatically broadcast here when Supabase is connected.
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode]);

  const prof = PROFESSIONS.find((p) => p.id === player.professionId) ?? PROFESSIONS[0];
  const dream = DREAMS.find((d) => d.id === player.dreamId) ?? DREAMS[0];
  const fin = computeFinances(player);

  function pushLog(msg: string) {
    setLogs((prev) => [`T${turn}: ${msg}`, ...prev].slice(0, 30));
  }

  function commitPlayer(updated: PlayerState) {
    const prog = evaluateProgression(updated);
    setPlayer(prog.next);
    if (prog.promotedToFastTrack) {
      pushLog(`ESCAPED SUBSISTENCE TRAP! Entered Agri-Tycoon Fast Track with ${formatMoney(prog.next.ftBaseIncome)} KEYO Day income.`);
    } else if (prog.wonByCashflow) {
      pushLog(`VICTORY! Added +${formatMoney(prog.next.ftAddedIncome)} Fast Track cash flow!`);
    }
  }

  function handleRoll(diceCount: 1 | 2) {
    if (player.isWinner || modal) return;
    const res = applyRoll(player, diceCount);
    setLastDice(res.dice.length === 2 ? `${res.dice[0]} + ${res.dice[1]} = ${res.dice[0] + res.dice[1]}` : `Rolled ${res.dice[0]}`);
    setTurn((t) => t + 1);
    if (res.passedPayday) {
      pushLog(`${player.track === "outer" ? "KEYO Harvest Day" : "Harvest Payday"}: +${formatMoney(res.paydayAmount)}`);
    }
    commitPlayer(res.next);

    const sp = res.landedSpace;
    if (sp.type === "opportunity") {
      setModal({ kind: "opportunity_choice" });
    } else if (sp.type === "doodad") {
      const dd = DOODADS[Math.floor(Math.random() * DOODADS.length)];
      setModal({
        kind: "info",
        title: `Doodad: ${dd.title}`,
        body: `${dd.desc} Mandatory cost: ${formatMoney(dd.cost)}.`,
        actionLabel: `Pay ${formatMoney(dd.cost)}`,
        onConfirm: () => {
          commitPlayer({ ...res.next, cash: res.next.cash - dd.cost });
          pushLog(`Doodad (${dd.title}): -${formatMoney(dd.cost)}`);
        },
      });
    } else if (sp.type === "market") {
      const mc = MARKET_CARDS[Math.floor(Math.random() * MARKET_CARDS.length)];
      if (mc.type === "dividend" && mc.amount) {
        setModal({
          kind: "info",
          title: mc.title,
          body: `${mc.desc} Bonus: +${formatMoney(mc.amount)}.`,
          actionLabel: "Collect Bonus",
          onConfirm: () => {
            commitPlayer({ ...res.next, cash: res.next.cash + (mc.amount || 0) });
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
          onConfirm: match
            ? () => {
                commitPlayer({
                  ...res.next,
                  cash: res.next.cash + sale,
                  assets: res.next.assets.filter((a) => a.id !== match.id),
                });
                pushLog(`Sold ${match.title} for ${formatMoney(sale)}!`);
              }
            : undefined,
        });
      }
    } else if (sp.type === "downsized") {
      const penalty = res.next.insured ? Math.round(fin.totalExpenses * 0.25) : fin.totalExpenses;
      setModal({
        kind: "info",
        title: res.next.insured ? "Climate Shock Covered by Agri-Insurance" : "Climate / Market Shock",
        body: res.next.insured
          ? `Agri-Insurance absorbed 75% of the shock. Deductible: ${formatMoney(penalty)}.`
          : `Uninsured climate shock costs one month of expenses (${formatMoney(penalty)}).`,
        actionLabel: `Pay ${formatMoney(penalty)}`,
        onConfirm: () => {
          commitPlayer({ ...res.next, cash: res.next.cash - penalty });
          pushLog(`Climate Shock: -${formatMoney(penalty)}`);
        },
      });
    } else if (sp.type === "audit") {
      const penalty = res.next.legalRetainer ? 0 : 40000;
      setModal({
        kind: "info",
        title: res.next.legalRetainer ? "Protected by Agri-Lawyer" : "Land & Contract Audit",
        body: penalty === 0 ? "Your Agri-Lawyer resolved the land title review at zero cost." : `Missing survey/contract documentation cost ${formatMoney(penalty)}.`,
        actionLabel: penalty ? `Pay ${formatMoney(penalty)}` : "Continue",
        onConfirm: () => {
          commitPlayer({ ...res.next, cash: res.next.cash - penalty });
          pushLog(penalty ? `Land Audit: -${formatMoney(penalty)}` : "Agri-Lawyer blocked audit (0 cost).");
        },
      });
    } else if (sp.type === "baby") {
      setModal({
        kind: "info",
        title: "New Family Addition!",
        body: `Monthly household expenses increase by +${formatMoney(res.next.childCost)}/mo.`,
        actionLabel: "Update Budget",
        onConfirm: () => {
          commitPlayer({ ...res.next, children: res.next.children + 1 });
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
        actionLabel: canBuy ? `Invest ${formatMoney(fd.cost)}` : "Not Enough Cash",
        onConfirm: canBuy
          ? () => {
              commitPlayer({ ...res.next, cash: res.next.cash - fd.cost, ftAddedIncome: res.next.ftAddedIncome + fd.cashflow });
              pushLog(`Fast Track Deal: ${fd.title} (+${formatMoney(fd.cashflow)} flow).`);
            }
          : undefined,
      });
    } else if (sp.type === "ft_dream" && sp.dreamId === dream.id && res.next.cash >= dream.cost) {
      setModal({
        kind: "info",
        title: `Your Dream: ${dream.name}`,
        body: `You landed on your chosen Dream with enough capital (${formatMoney(dream.cost)})!`,
        actionLabel: "Buy Dream & WIN KEYO!",
        onConfirm: () => {
          commitPlayer({ ...res.next, cash: res.next.cash - dream.cost, isWinner: true });
          pushLog(`VICTORY! Purchased Dream: ${dream.name}!`);
        },
      });
    }
  }

  function borrowFromBank(amount: number) {
    if (player.track === "outer") return;
    commitPlayer({
      ...player,
      cash: player.cash + amount,
      liabilities: [
        ...player.liabilities,
        { id: `bank_${Date.now()}`, name: `${bankBrand} Agri Loan`, balance: amount, monthly: Math.round(amount * 0.1) },
      ],
    });
    pushLog(`Borrowed ${formatMoney(amount)} from ${bankBrand}.`);
  }

  function repayLiability(id: string) {
    const liab = player.liabilities.find((l) => l.id === id);
    if (!liab || player.cash < liab.balance) return;
    commitPlayer({
      ...player,
      cash: player.cash - liab.balance,
      liabilities: player.liabilities.filter((l) => l.id !== id),
    });
    pushLog(`Paid off ${liab.name} (${formatMoney(liab.balance)}).`);
  }

  const pct =
    player.track === "inner"
      ? Math.min(100, Math.round((fin.passiveIncome / Math.max(1, fin.totalExpenses)) * 100))
      : Math.min(100, Math.round((player.ftAddedIncome / FAST_TRACK_WIN_INCREMENT) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* HUD */}
      <div className="bg-emerald-950 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-lg">{player.displayName} — {prof.name}</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-emerald-950">
              Room {roomCode}
            </span>
          </div>
          <div className="text-xs text-emerald-200">
            Dream: <strong>{dream.name}</strong> &bull; {player.track === "outer" ? "Agri-Tycoon Fast Track" : "Subsistence Track"} &bull; Turn {turn}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBankOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold"
          >
            {bankBrand} Desk
          </button>
          <button
            type="button"
            onClick={() => setPlayer((p) => ({ ...p, insured: p.professionId === "insurer" ? true : !p.insured }))}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Agri-Insurance: {player.insured ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setPlayer((p) => ({ ...p, legalRetainer: p.professionId === "lawyer" ? true : !p.legalRetainer }))}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Agri-Lawyer: {player.legalRetainer ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <KeyoBoardCanvas players={[player]} activePlayerId={player.id} bankBrand={bankBrand} />
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <div className="font-bold text-slate-900 text-sm">Last Roll: {lastDice}</div>
                <div>{player.isWinner ? "Champion! You won KEYO!" : "Roll dice to advance along the value chain."}</div>
              </div>
              <button
                type="button"
                disabled={player.isWinner || Boolean(modal)}
                onClick={() => handleRoll(player.track === "outer" ? 2 : 1)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-emerald-950 font-extrabold text-sm disabled:opacity-50"
              >
                {player.track === "outer" ? "Roll 2 Dice (Fast Track)" : "Roll Dice"}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h2 className="text-xs font-extrabold uppercase text-slate-500 mb-2">Room Activity Log</h2>
            <div className="space-y-1 max-h-40 overflow-y-auto text-xs text-slate-700">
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
                <div className="text-2xl font-black text-emerald-900">{formatMoney(player.cash)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-slate-500">Monthly Cash Flow</div>
                <div className="text-xl font-black text-amber-600">
                  {formatMoney(player.track === "outer" ? player.ftBaseIncome + player.ftAddedIncome : fin.monthlyCashFlow)}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>{player.track === "inner" ? "Escape Progress (Passive > Expenses)" : "Fast Track Progress"}</span>
                <span className="font-bold text-emerald-800">{pct}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-600 to-amber-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Income Statement</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-emerald-50">Salary: <strong>{formatMoney(player.salary)}</strong></div>
              <div className="p-2.5 rounded-xl bg-amber-50">Passive: <strong>{formatMoney(fin.passiveIncome)}</strong></div>
              <div className="p-2.5 rounded-xl bg-slate-50">Total Inc: <strong>{formatMoney(fin.totalIncome)}</strong></div>
              <div className="p-2.5 rounded-xl bg-rose-50">Total Exp: <strong className="text-rose-800">{formatMoney(fin.totalExpenses)}</strong></div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Assets ({player.assets.length}) &amp; Liabilities ({player.liabilities.length})</h2>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {player.assets.length === 0 ? (
                <div className="text-slate-400 italic">No assets yet—land on Opportunity tiles to acquire agribusiness deals.</div>
              ) : (
                player.assets.map((a) => (
                  <div key={a.id} className="flex justify-between p-2 rounded-lg bg-emerald-50">
                    <span className="font-bold">{a.title}</span>
                    <span className="font-extrabold text-emerald-800">+{formatMoney(a.cashflow)}/mo</span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-100 max-h-32 overflow-y-auto">
              {player.liabilities.map((l) => (
                <div key={l.id} className="flex justify-between p-2 rounded-lg bg-rose-50">
                  <span className="font-bold">{l.name} ({formatMoney(l.balance)})</span>
                  <span className="font-bold text-rose-700">-{formatMoney(l.monthly)}/mo</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Event Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            {modal.kind === "opportunity_choice" && (
              <>
                <div className="bg-emerald-900 text-white px-5 py-4 font-black">Choose Deal Deck</div>
                <div className="p-5 text-sm text-slate-700 space-y-2">
                  <p>Pick a Small Deal (lower capital) or a Big Deal (higher passive cash flow).</p>
                  <p className="text-xs text-slate-500">Cash on hand: <strong>{formatMoney(player.cash)}</strong></p>
                </div>
                <div className="px-5 py-3 bg-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal({ kind: "deal", deal: SMALL_DEALS[Math.floor(Math.random() * SMALL_DEALS.length)] })}
                    className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold"
                  >
                    Small Deal
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ kind: "deal", deal: BIG_DEALS[Math.floor(Math.random() * BIG_DEALS.length)] })}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-emerald-950 text-xs font-extrabold"
                  >
                    Big Deal
                  </button>
                </div>
              </>
            )}

            {modal.kind === "deal" && (
              <>
                <div className="bg-emerald-900 text-white px-5 py-4">
                  <div className="text-[11px] text-amber-300 font-bold uppercase">{modal.deal.partner}</div>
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
                  <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl bg-slate-200 text-xs font-bold">
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = buyDealWithOptionalLoan(player, modal.deal, bankBrand);
                      commitPlayer(next);
                      pushLog(`Acquired ${modal.deal.title} (+${formatMoney(modal.deal.cashflow)}/mo).`);
                      setModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold"
                  >
                    {player.cash >= modal.deal.down ? "Buy Deal" : `${bankBrand} Finance & Buy`}
                  </button>
                </div>
              </>
            )}

            {modal.kind === "info" && (
              <>
                <div className="bg-emerald-900 text-white px-5 py-4 font-black">{modal.title}</div>
                <div className="p-5 text-sm text-slate-700">{modal.body}</div>
                <div className="px-5 py-3 bg-slate-50 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (modal.onConfirm) modal.onConfirm();
                      setModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold"
                  >
                    {modal.actionLabel || "Continue"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Keyo Bank Modal */}
      {bankOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-emerald-950 text-white px-5 py-4 flex justify-between items-center">
              <div>
                <div className="text-[11px] uppercase font-bold text-amber-300">White-Label Banking Slot</div>
                <div className="font-black text-base">{bankBrand} Agribusiness Desk</div>
              </div>
              <button type="button" onClick={() => setBankOpen(false)} className="text-lg font-bold">&times;</button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => borrowFromBank(50000)} className="p-3 rounded-xl bg-emerald-900 text-white font-bold">
                  Borrow KES 50,000 (+5k/mo)
                </button>
                <button type="button" onClick={() => borrowFromBank(200000)} className="p-3 rounded-xl bg-amber-500 text-emerald-950 font-extrabold">
                  Borrow KES 200,000 (+20k/mo)
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="font-bold uppercase text-slate-500">Repay Liabilities</div>
                {player.liabilities.map((l) => (
                  <div key={l.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border">
                    <div>
                      <div className="font-bold">{l.name}</div>
                      <div className="text-slate-500">{formatMoney(l.balance)} &bull; {formatMoney(l.monthly)}/mo</div>
                    </div>
                    <button
                      type="button"
                      disabled={player.cash < l.balance}
                      onClick={() => repayLiability(l.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white font-bold disabled:bg-slate-200 disabled:text-slate-400"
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
