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

interface ChatMsg {
  id: string;
  sender_name: string;
  message: string;
  created_at: string;
}

interface RoomPlayerRow {
  id: string;
  display_name: string;
  seat_index: number;
  profession_id: string;
  dream_id: string;
  track: "inner" | "outer";
  board_position: number;
  cash: number;
  salary: number;
  taxes: number;
  base_expenses: number;
  children: number;
  child_cost: number;
  insured: boolean;
  legal_retainer: boolean;
  charity_turns: number;
  assets: PlayerState["assets"];
  liabilities: PlayerState["liabilities"];
  ft_base_income: number;
  ft_added_income: number;
  is_winner: boolean;
}

function mapRowToPlayer(r: RoomPlayerRow): PlayerState {
  return {
    id: r.id,
    displayName: r.display_name,
    professionId: r.profession_id,
    dreamId: r.dream_id,
    track: r.track,
    boardPosition: r.board_position,
    cash: Number(r.cash) || 0,
    salary: Number(r.salary) || 0,
    taxes: Number(r.taxes) || 0,
    baseExpenses: Number(r.base_expenses) || 0,
    children: Number(r.children) || 0,
    childCost: Number(r.child_cost) || 10000,
    insured: Boolean(r.insured),
    legalRetainer: Boolean(r.legal_retainer),
    charityTurns: Number(r.charity_turns) || 0,
    assets: Array.isArray(r.assets) ? r.assets : [],
    liabilities: Array.isArray(r.liabilities) ? r.liabilities : [],
    ftBaseIncome: Number(r.ft_base_income) || 0,
    ftAddedIncome: Number(r.ft_added_income) || 0,
    isWinner: Boolean(r.is_winner),
  };
}

export default function PlayRoomPage() {
  const params = useParams<{ roomCode: string }>();
  const search = useSearchParams();
  const roomCode = (params?.roomCode || "SOLO01").toUpperCase();
  const mySeat = Number(search.get("seat") || "0");
  const myPid = search.get("pid") || "";

  const initialPlayer = useMemo(() => {
    const profId = search.get("prof") || PROFESSIONS[0].id;
    const dreamId = search.get("dream") || DREAMS[0].id;
    const name = search.get("name") || "Agri Investor";
    return createPlayerState(myPid || "local_p1", name, profId, dreamId);
  }, [search, myPid]);

  const [roomId, setRoomId] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerState[]>([initialPlayer]);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [bankBrand, setBankBrand] = useState("Keyo Bank");
  const [turn, setTurn] = useState(1);
  const [lastDice, setLastDice] = useState<string>("—");
  const [logs, setLogs] = useState<string[]>([
    `Entered room ${roomCode}. Invite up to 5 friends with code ${roomCode}!`,
  ]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [copied, setCopied] = useState(false);

  const myPlayer = players[mySeat] || players[0];
  const isMyTurn = players.length <= 1 || currentTurnIndex % players.length === mySeat;

  // Load room, seated players, active bank brand, chat history & subscribe to Realtime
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

    let activeRoomId: string | null = null;

    async function hydrateRoom() {
      if (!supabase) return;
      const { data: room } = await supabase
        .from("game_rooms")
        .select("*")
        .eq("room_code", roomCode)
        .maybeSingle();

      if (!room) return;
      activeRoomId = room.id;
      setRoomId(room.id);
      setCurrentTurnIndex(room.current_turn_index || 0);
      setTurn(room.turn_number || 1);

      const [{ data: rpRows }, { data: msgs }] = await Promise.all([
        supabase.from("room_players").select("*").eq("room_id", room.id).order("seat_index", { ascending: true }),
        supabase.from("room_messages").select("*").eq("room_id", room.id).order("created_at", { ascending: true }).limit(50),
      ]);

      if (rpRows && rpRows.length > 0) {
        setPlayers(rpRows.map((r) => mapRowToPlayer(r as RoomPlayerRow)));
      }
      if (msgs) setChatMsgs(msgs as ChatMsg[]);
    }

    hydrateRoom();

    const channel = supabase
      .channel(`keyo_room:${roomCode}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "room_players" }, () => {
        hydrateRoom();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "game_rooms" }, () => {
        hydrateRoom();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_messages" }, (payload) => {
        const m = payload.new as ChatMsg & { room_id?: string };
        if (!activeRoomId || m.room_id === activeRoomId) {
          setChatMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomCode]);

  const prof = PROFESSIONS.find((p) => p.id === myPlayer.professionId) ?? PROFESSIONS[0];
  const dream = DREAMS.find((d) => d.id === myPlayer.dreamId) ?? DREAMS[0];
  const fin = computeFinances(myPlayer);

  function pushLog(msg: string) {
    setLogs((prev) => [`T${turn}: ${msg}`, ...prev].slice(0, 30));
  }

  async function syncPlayerToDb(updated: PlayerState, advanceTurn: boolean) {
    setPlayers((prev) => prev.map((p, idx) => (idx === mySeat ? updated : p)));
    const nextTurnIdx = advanceTurn ? (currentTurnIndex + 1) % Math.max(1, players.length) : currentTurnIndex;
    if (advanceTurn) setCurrentTurnIndex(nextTurnIdx);

    const supabase = createClient();
    if (!supabase || !roomId) return;

    await supabase
      .from("room_players")
      .update({
        track: updated.track,
        board_position: updated.boardPosition,
        cash: updated.cash,
        children: updated.children,
        insured: updated.insured,
        legal_retainer: updated.legalRetainer,
        charity_turns: updated.charityTurns,
        assets: updated.assets,
        liabilities: updated.liabilities,
        ft_base_income: updated.ftBaseIncome,
        ft_added_income: updated.ftAddedIncome,
        is_winner: updated.isWinner,
        updated_at: new Date().toISOString(),
      })
      .eq("room_id", roomId)
      .eq("seat_index", mySeat);

    if (advanceTurn) {
      await supabase
        .from("game_rooms")
        .update({ current_turn_index: nextTurnIdx, turn_number: turn + 1 })
        .eq("id", roomId);
    }
  }

  function commitPlayer(updated: PlayerState, advanceTurn = false) {
    const prog = evaluateProgression(updated);
    syncPlayerToDb(prog.next, advanceTurn);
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
      pushLog(`${myPlayer.track === "outer" ? "KEYO Harvest Day" : "Harvest Payday"}: +${formatMoney(res.paydayAmount)}`);
    }

    const sp = res.landedSpace;
    const needsModal = ["opportunity", "doodad", "market", "downsized", "audit", "baby", "ft_deal", "ft_dream"].includes(sp.type);
    commitPlayer(res.next, !needsModal);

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
          body: `${mc.desc} ${res.next.insured ? `Agri-Insurance cut cost to ${formatMoney(hit)}.` : `Cost: ${formatMoney(hit)}.`}`,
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
              commitPlayer(
                { ...res.next, cash: res.next.cash + sale, assets: res.next.assets.filter((a) => a.id !== match.id) },
                true
              );
              pushLog(`Sold ${match.title} for ${formatMoney(sale)}!`);
            } else {
              commitPlayer(res.next, true);
            }
          },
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
          commitPlayer({ ...res.next, cash: res.next.cash - penalty }, true);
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
          commitPlayer({ ...res.next, cash: res.next.cash - penalty }, true);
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
        body: canWin ? `You landed on your chosen Dream with enough capital (${formatMoney(dream.cost)})!` : "Keep building capital to buy your chosen Dream!",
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

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");

    const localMsg: ChatMsg = {
      id: `local_${Date.now()}`,
      sender_name: myPlayer.displayName,
      message: text,
      created_at: new Date().toISOString(),
    };

    const supabase = createClient();
    if (supabase && roomId) {
      await supabase.from("room_messages").insert({
        room_id: roomId,
        sender_name: myPlayer.displayName,
        message: text,
      });
    } else {
      setChatMsgs((prev) => [...prev, localMsg]);
    }
  }

  function copyInviteCode() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`Join my KEYO Agribusiness Game! Room Code: ${roomCode} at ${window.location.origin}/lobby`).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function borrowFromBank(amount: number) {
    if (myPlayer.track === "outer") return;
    commitPlayer({
      ...myPlayer,
      cash: myPlayer.cash + amount,
      liabilities: [
        ...myPlayer.liabilities,
        { id: `bank_${Date.now()}`, name: `${bankBrand} Agri Loan`, balance: amount, monthly: Math.round(amount * 0.1) },
      ],
    });
    pushLog(`Borrowed ${formatMoney(amount)} from ${bankBrand}.`);
  }

  function repayLiability(id: string) {
    const liab = myPlayer.liabilities.find((l) => l.id === id);
    if (!liab || myPlayer.cash < liab.balance) return;
    commitPlayer({
      ...myPlayer,
      cash: myPlayer.cash - liab.balance,
      liabilities: myPlayer.liabilities.filter((l) => l.id !== id),
    });
    pushLog(`Paid off ${liab.name} (${formatMoney(liab.balance)}).`);
  }

  const pct =
    myPlayer.track === "inner"
      ? Math.min(100, Math.round((fin.passiveIncome / Math.max(1, fin.totalExpenses)) * 100))
      : Math.min(100, Math.round((myPlayer.ftAddedIncome / FAST_TRACK_WIN_INCREMENT) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* HUD */}
      <div className="bg-emerald-950 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-extrabold text-lg">{myPlayer.displayName} — {prof.name}</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-emerald-950">
              Room {roomCode}
            </span>
            <button
              type="button"
              onClick={copyInviteCode}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white"
            >
              {copied ? "Invite Copied!" : "Copy Invite"}
            </button>
          </div>
          <div className="text-xs text-emerald-200 mt-0.5">
            Dream: <strong>{dream.name}</strong> &bull; {myPlayer.track === "outer" ? "Agri-Tycoon Fast Track" : "Subsistence Track"} &bull; Turn {turn}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setBankOpen(true)} className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold">
            {bankBrand} Desk
          </button>
          <button
            type="button"
            onClick={() => commitPlayer({ ...myPlayer, insured: myPlayer.professionId === "insurer" ? true : !myPlayer.insured })}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Agri-Insurance: {myPlayer.insured ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => commitPlayer({ ...myPlayer, legalRetainer: myPlayer.professionId === "lawyer" ? true : !myPlayer.legalRetainer })}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Agri-Lawyer: {myPlayer.legalRetainer ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* Multiplayer Roster Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-wrap items-center gap-2 text-xs">
        <span className="font-extrabold uppercase text-slate-500 mr-1">Players ({players.length}/6):</span>
        {players.map((p, idx) => {
          const isActive = idx === currentTurnIndex % Math.max(1, players.length);
          const pFin = computeFinances(p);
          return (
            <div
              key={p.id + idx}
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 ${
                isActive ? "border-amber-500 bg-amber-50 font-bold" : "border-slate-200 bg-slate-50"
              }`}
            >
              <span>{isActive ? "▶ " : ""}{p.displayName}</span>
              <span className="text-emerald-800">{formatMoney(p.cash)}</span>
              <span className="text-[10px] text-slate-500">Passive: {formatMoney(pFin.passiveIncome)}</span>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <KeyoBoardCanvas players={players} activePlayerId={players[currentTurnIndex % Math.max(1, players.length)]?.id || myPlayer.id} bankBrand={bankBrand} />
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <div className="font-bold text-slate-900 text-sm">Last Roll: {lastDice}</div>
                <div>{isMyTurn ? "Your turn! Roll to advance." : `Waiting for ${players[currentTurnIndex % players.length]?.displayName}'s turn...`}</div>
              </div>
              <button
                type="button"
                disabled={myPlayer.isWinner || Boolean(modal) || !isMyTurn}
                onClick={() => handleRoll(myPlayer.track === "outer" ? 2 : 1)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-emerald-950 font-extrabold text-sm disabled:opacity-50"
              >
                {myPlayer.track === "outer" ? "Roll 2 Dice (Fast Track)" : "Roll Dice"}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h2 className="text-xs font-extrabold uppercase text-slate-500 mb-2">Room Activity Log</h2>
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
                <div className="text-2xl font-black text-emerald-900">{formatMoney(myPlayer.cash)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-slate-500">Monthly Cash Flow</div>
                <div className="text-xl font-black text-amber-600">
                  {formatMoney(myPlayer.track === "outer" ? myPlayer.ftBaseIncome + myPlayer.ftAddedIncome : fin.monthlyCashFlow)}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>{myPlayer.track === "inner" ? "Escape Progress (Passive > Expenses)" : "Fast Track Progress"}</span>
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
              <div className="p-2.5 rounded-xl bg-emerald-50">Salary: <strong>{formatMoney(myPlayer.salary)}</strong></div>
              <div className="p-2.5 rounded-xl bg-amber-50">Passive: <strong>{formatMoney(fin.passiveIncome)}</strong></div>
              <div className="p-2.5 rounded-xl bg-slate-50">Total Inc: <strong>{formatMoney(fin.totalIncome)}</strong></div>
              <div className="p-2.5 rounded-xl bg-rose-50">Total Exp: <strong className="text-rose-800">{formatMoney(fin.totalExpenses)}</strong></div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Assets ({myPlayer.assets.length}) &amp; Liabilities ({myPlayer.liabilities.length})</h2>
            <div className="space-y-1 max-h-28 overflow-y-auto">
              {myPlayer.assets.length === 0 ? (
                <div className="text-slate-400 italic">No assets yet—land on Opportunity tiles to invest.</div>
              ) : (
                myPlayer.assets.map((a) => (
                  <div key={a.id} className="flex justify-between p-1.5 rounded-lg bg-emerald-50">
                    <span className="font-bold">{a.title}</span>
                    <span className="font-extrabold text-emerald-800">+{formatMoney(a.cashflow)}/mo</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live In-Room Multiplayer Chat */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
            <h2 className="font-extrabold uppercase text-slate-500">Live Room Chat</h2>
            <div className="space-y-1.5 max-h-36 overflow-y-auto bg-slate-50 rounded-xl p-2.5">
              {chatMsgs.length === 0 ? (
                <div className="text-slate-400 italic">Say hello or negotiate deals with players in Room {roomCode}...</div>
              ) : (
                chatMsgs.map((m) => (
                  <div key={m.id}>
                    <strong className="text-emerald-900">{m.sender_name}:</strong>{" "}
                    <span className="text-slate-700">{m.message}</span>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message room..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-emerald-900 text-white font-bold">
                Send
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Event Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            {modal.kind === "opportunity_choice" && (
              <>
                <div className="bg-emerald-900 text-white px-5 py-4 font-black">Choose Deal Deck (50 Deals)</div>
                <div className="p-5 text-sm text-slate-700 space-y-2">
                  <p>Pick a Small Deal (28 options) or a Big Deal (22 options).</p>
                  <p className="text-xs text-slate-500">Cash on hand: <strong>{formatMoney(myPlayer.cash)}</strong></p>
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
                  <button
                    type="button"
                    onClick={() => {
                      commitPlayer(myPlayer, true);
                      setModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-200 text-xs font-bold"
                  >
                    Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = buyDealWithOptionalLoan(myPlayer, modal.deal, bankBrand);
                      commitPlayer(next, true);
                      pushLog(`Acquired ${modal.deal.title} (+${formatMoney(modal.deal.cashflow)}/mo).`);
                      setModal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-bold"
                  >
                    {myPlayer.cash >= modal.deal.down ? "Buy Deal" : `${bankBrand} Finance & Buy`}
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

      {/* Bank Desk Modal */}
      {bankOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-emerald-950 text-white px-5 py-4 flex justify-between items-center">
              <div>
                <div className="text-[11px] uppercase font-bold text-amber-300">Active Banking Slot</div>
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
