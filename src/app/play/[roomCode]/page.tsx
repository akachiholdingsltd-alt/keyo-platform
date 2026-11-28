"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import GlobalOnlineBar from "@/components/GlobalOnlineBar";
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
  INNER_SPACES,
  MARKET_CARDS,
  OUTER_SPACES,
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
import { getPiecesForCountry } from "@/lib/game/tokens";

type ActiveModal =
  | null
  | { kind: "opportunity_choice" }
  | { kind: "deal"; deal: DealCard; deckTag?: string }
  | { kind: "crisis"; crisis: RealismCrisis; nextState: PlayerState }
  | { kind: "info"; title: string; body: string; actionLabel?: string; onConfirm?: () => void };

interface ChatMsg {
  id: string;
  sender_name: string;
  message: string;
}

interface ResolvedSponsorSlot {
  id: string;
  slotName: string;
  defaultBrand: string;
  activeBrand: string;
  adHeadline: string;
  adDescription: string;
  ctaUrl: string;
  isSponsored: boolean;
  brandLogoUrl?: string;
  productImageUrl?: string;
}

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

// Lightweight Web Audio sound synthesizer (zero audio file downloads)
let sharedAudioCtx: AudioContext | null = null;
function playSfx(enabled: boolean, kind: "dice" | "hop" | "payday" | "buy" | "shock" | "win") {
  if (!enabled || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
    const beep = (freq: number, dur: number, delay: number, type: OscillatorType = "sine", vol = 0.07) => {
      if (!sharedAudioCtx) return;
      const osc = sharedAudioCtx.createOscillator();
      const g = sharedAudioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime + delay);
      g.gain.setValueAtTime(vol, sharedAudioCtx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, sharedAudioCtx.currentTime + delay + dur);
      osc.connect(g);
      g.connect(sharedAudioCtx.destination);
      osc.start(sharedAudioCtx.currentTime + delay);
      osc.stop(sharedAudioCtx.currentTime + delay + dur);
    };
    if (kind === "dice") { beep(290, 0.06, 0, "triangle"); beep(420, 0.07, 0.06, "triangle"); }
    else if (kind === "hop") { beep(520, 0.04, 0, "sine", 0.04); }
    else if (kind === "payday") { beep(523, 0.12, 0); beep(659, 0.12, 0.1); beep(784, 0.2, 0.2); }
    else if (kind === "buy") { beep(440, 0.1, 0); beep(660, 0.16, 0.09); }
    else if (kind === "shock") { beep(210, 0.18, 0, "sawtooth", 0.05); beep(160, 0.22, 0.15, "sawtooth", 0.05); }
    else if (kind === "win") { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, i * 0.11, "triangle", 0.09)); }
  } catch {}
}

function shuffleIndices(len: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sortPlayersDeterministically(list: PlayerState[], seats: Record<string, number>): PlayerState[] {
  return [...list].sort((a, b) => {
    const sa = seats[a.id] ?? (a.id.startsWith("bot_") ? 99 : 50);
    const sb = seats[b.id] ?? (b.id.startsWith("bot_") ? 99 : 50);
    if (sa !== sb) return sa - sb;
    return a.id.localeCompare(b.id);
  });
}

export default function PlayRoomPage() {
  const params = useParams<{ roomCode: string }>();
  const search = useSearchParams();
  const roomCode = (params?.roomCode || "SOLO01").toUpperCase();
  const mySeat = Number(search.get("seat") || "0");
  const myCountryCode = (search.get("country") || "KE").toUpperCase();
  const withBots = search.get("bots") === "1";
  const myCountry = getCountry(myCountryCode);
  const myPieceIcon = search.get("piece") || getPiecesForCountry(myCountryCode)[0].icon;
  const myPieceName = search.get("pieceName") || getPiecesForCountry(myCountryCode)[0].name;
  const [fbText, setFbText] = useState("");
  const [fbSent, setFbSent] = useState<string | null>(null);

  const [myPlayerId] = useState<string>(() => {
    const pid = search.get("pid");
    if (pid && pid.trim()) return pid.trim();
    return `p_${roomCode}_s${mySeat}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  });

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Fisher-Yates shuffled no-repeat decks (never shows the same deal twice in a row!)
  const decksRef = useRef<{
    small: number[];
    big: number[];
    market: number[];
    doodad: number[];
    crisis: number[];
    ft: number[];
    smallDrawn: number;
    bigDrawn: number;
  }>({
    small: shuffleIndices(SMALL_DEALS.length),
    big: shuffleIndices(BIG_DEALS.length),
    market: shuffleIndices(MARKET_CARDS.length),
    doodad: shuffleIndices(DOODADS.length),
    crisis: shuffleIndices(REALISM_CRISES.length),
    ft: shuffleIndices(FAST_TRACK_DEALS.length),
    smallDrawn: 0,
    bigDrawn: 0,
  });

  function drawSmallDeal(): { deal: DealCard; tag: string } {
    if (decksRef.current.small.length === 0) {
      decksRef.current.small = shuffleIndices(SMALL_DEALS.length);
      decksRef.current.smallDrawn = 0;
    }
    const idx = decksRef.current.small.pop()!;
    decksRef.current.smallDrawn += 1;
    return { deal: SMALL_DEALS[idx], tag: `Small Deal #${decksRef.current.smallDrawn} of ${SMALL_DEALS.length}` };
  }

  function drawBigDeal(): { deal: DealCard; tag: string } {
    if (decksRef.current.big.length === 0) {
      decksRef.current.big = shuffleIndices(BIG_DEALS.length);
      decksRef.current.bigDrawn = 0;
    }
    const idx = decksRef.current.big.pop()!;
    decksRef.current.bigDrawn += 1;
    return { deal: BIG_DEALS[idx], tag: `Big Deal #${decksRef.current.bigDrawn} of ${BIG_DEALS.length}` };
  }

  function drawMarketCard() {
    if (decksRef.current.market.length === 0) decksRef.current.market = shuffleIndices(MARKET_CARDS.length);
    return MARKET_CARDS[decksRef.current.market.pop()!];
  }

  function drawDoodadCard() {
    if (decksRef.current.doodad.length === 0) decksRef.current.doodad = shuffleIndices(DOODADS.length);
    return DOODADS[decksRef.current.doodad.pop()!];
  }

  function drawCrisisCard() {
    if (decksRef.current.crisis.length === 0) decksRef.current.crisis = shuffleIndices(REALISM_CRISES.length);
    return REALISM_CRISES[decksRef.current.crisis.pop()!];
  }

  function drawFtDeal() {
    if (decksRef.current.ft.length === 0) decksRef.current.ft = shuffleIndices(FAST_TRACK_DEALS.length);
    return FAST_TRACK_DEALS[decksRef.current.ft.pop()!];
  }

  const initialPlayers = useMemo(() => {
    const profId = search.get("prof") || PROFESSIONS[0].id;
    const dreamId = search.get("dream") || DREAMS[0].id;
    const urlName = (search.get("name") || "").trim();
    const fallbackName = mySeat === 0 ? "Player 1" : `Player ${mySeat + 1}`;
    const name = urlName && urlName !== "Agri Investor" ? urlName : fallbackName;
    const me = createPlayerState(myPlayerId, name, profId, dreamId);
    if (!withBots) return [me];
    const bot1Country = myCountryCode === "GH" ? "Kenya" : "Ghana";
    const bot2Country = myCountryCode === "ZA" ? "Nigeria" : "South Africa";
    const bot1 = createPlayerState("bot_1", `Amara (${bot1Country} AI)`, "aggregator", "d3");
    const bot2 = createPlayerState("bot_2", `Sipho (${bot2Country} AI)`, "storage", "d4");
    return [me, bot1, bot2];
  }, [search, withBots, myCountryCode, myPlayerId, mySeat]);

  const [players, setPlayers] = useState<PlayerState[]>(initialPlayers);
  const [playerSeats, setPlayerSeats] = useState<Record<string, number>>(() => ({
    [myPlayerId]: mySeat,
    bot_1: 98,
    bot_2: 99,
  }));
  const [pieceIcons, setPieceIcons] = useState<Record<string, string>>(() => ({
    [myPlayerId]: myPieceIcon,
    bot_1: myCountryCode === "GH" ? "🦁" : "👑",
    bot_2: myCountryCode === "ZA" ? "🦅" : "🦌",
  }));
  const [playerCountries, setPlayerCountries] = useState<Record<string, string>>(() => ({
    [myPlayerId]: myCountryCode,
    bot_1: myCountryCode === "GH" ? "KE" : "GH",
    bot_2: myCountryCode === "ZA" ? "NG" : "ZA",
  }));
  const [activeTurnPlayerId, setActiveTurnPlayerId] = useState<string>(initialPlayers[0]?.id || myPlayerId);
  const [remoteStatus, setRemoteStatus] = useState<string | null>(null);
  const [geoSlots, setGeoSlots] = useState<Record<string, ResolvedSponsorSlot>>({});
  const [turn, setTurn] = useState(1);
  const [diceVisual, setDiceVisual] = useState<string>("🎲 —");
  const [isAnimating, setIsAnimating] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showCoach, setShowCoach] = useState(true);
  const [activeTab, setActiveTab] = useState<"finances" | "assets" | "chat">("finances");
  const [cashPulse, setCashPulse] = useState<string | null>(null);

  const [agronomistPlan, setAgronomistPlan] = useState(false);
  const [coopMember, setCoopMember] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    `Entered Room ${roomCode} representing ${myCountry.name} (${myCountry.bloc}).`,
  ]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [bankOpen, setBankOpen] = useState(false);

  // AfCFTA Trade Desk Modal
  const [tradeOpen, setTradeOpen] = useState(false);
  const [destCode, setDestCode] = useState(myCountryCode === "KE" ? "GH" : "KE");
  const [selectedExport, setSelectedExport] = useState(myCountry.exports[0] || "Processed Tea");
  const [selectedMode, setSelectedMode] = useState<"air" | "sea" | "road">("air");
  const [usePapss, setUsePapss] = useState(true);

  // Ephemeral Broadcast Chat & Realtime Room Sync Refs
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [copied, setCopied] = useState(false);
  const broadcastRef = useRef<ReturnType<NonNullable<ReturnType<typeof createClient>>["channel"]> | null>(null);
  const playersRef = useRef<PlayerState[]>(players);
  const playerSeatsRef = useRef<Record<string, number>>(playerSeats);
  const pieceIconsRef = useRef<Record<string, string>>(pieceIcons);
  const playerCountriesRef = useRef<Record<string, string>>(playerCountries);
  const activeTurnIdRef = useRef<string>(activeTurnPlayerId);
  const turnRef = useRef<number>(turn);
  const diceVisualRef = useRef<string>(diceVisual);
  const soundOnRef = useRef<boolean>(soundOn);

  useEffect(() => { playersRef.current = players; }, [players]);
  useEffect(() => { playerSeatsRef.current = playerSeats; }, [playerSeats]);
  useEffect(() => { pieceIconsRef.current = pieceIcons; }, [pieceIcons]);
  useEffect(() => { playerCountriesRef.current = playerCountries; }, [playerCountries]);
  useEffect(() => { activeTurnIdRef.current = activeTurnPlayerId; }, [activeTurnPlayerId]);
  useEffect(() => { turnRef.current = turn; }, [turn]);
  useEffect(() => { diceVisualRef.current = diceVisual; }, [diceVisual]);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);

  const myPlayer = players.find((p) => p.id === myPlayerId) || players[0];
  const activePlayer = players.find((p) => p.id === activeTurnPlayerId) || players[0] || myPlayer;
  const isMyTurn = !isAnimating && !myPlayer.isWinner && activePlayer.id === myPlayer.id;
  const activeMacro = MACRO_CYCLES[Math.floor((turn - 1) / 4) % MACRO_CYCLES.length];
  const corridor = useMemo(() => resolveTradeCorridor(myCountryCode, destCode), [myCountryCode, destCode]);

  const bankSlot = geoSlots.bank;
  function resolveDealPartner(deal: DealCard) {
    let slotId = "bank";
    if (deal.assetType === "agrovet" || deal.assetType === "crop") slotId = "agrovet";
    else if (deal.assetType === "storage" || deal.assetType === "logistics") slotId = "coldchain";
    else if (deal.assetType === "export") slotId = "marketing";
    const sl = geoSlots[slotId];
    if (sl?.isSponsored) {
      return {
        label: `${sl.activeBrand} — ${deal.partner.replace(/Keyo Bank/gi, sl.activeBrand)}`,
        logo: sl.brandLogoUrl || "",
        image: sl.productImageUrl || "",
      };
    }
    return { label: deal.partner.replace(/Keyo Bank/gi, bankBrand), logo: bankSlot?.brandLogoUrl || "", image: "" };
  }

  const bankBrand = bankSlot?.activeBrand || "Keyo Bank";
  const insBrand = geoSlots.insurance ? (geoSlots.insurance.isSponsored ? geoSlots.insurance.activeBrand : `${geoSlots.insurance.defaultBrand} (Open Bid)`) : "Keyo Shield Insurance";
  const legalBrand = geoSlots.legal ? (geoSlots.legal.isSponsored ? geoSlots.legal.activeBrand : `${geoSlots.legal.defaultBrand} (Open Bid)`) : "Keyo Agri-Legal";
  const agrovetBrand = geoSlots.agrovet ? (geoSlots.agrovet.isSponsored ? geoSlots.agrovet.activeBrand : `${geoSlots.agrovet.defaultBrand} (Open Bid)`) : "Keyo Certified Inputs";

  function broadcastSyncState(
    nextPlayers: PlayerState[],
    nextActiveId: string,
    nextTurn: number,
    nextSeats: Record<string, number> = playerSeatsRef.current,
    nextIcons: Record<string, string> = pieceIconsRef.current,
    nextCountries: Record<string, string> = playerCountriesRef.current,
    nextDice: string = diceVisualRef.current,
    lastLog?: string
  ) {
    if (!broadcastRef.current) return;
    broadcastRef.current.send({
      type: "broadcast",
      event: "sync_state",
      payload: {
        senderId: myPlayerId,
        players: nextPlayers,
        playerSeats: nextSeats,
        pieceIcons: nextIcons,
        playerCountries: nextCountries,
        activeTurnPlayerId: nextActiveId,
        turn: nextTurn,
        diceVisual: nextDice,
        lastLog,
      },
    });
  }

  function broadcastTurnStatus(text: string | null) {
    if (!broadcastRef.current) return;
    broadcastRef.current.send({
      type: "broadcast",
      event: "turn_status",
      payload: { senderId: myPlayerId, text },
    });
  }

  function handleSaveUsername(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) {
      setEditingName(false);
      return;
    }
    try { window.localStorage.setItem("keyo_username", cleaned); } catch {}
    const nextPlayers = playersRef.current.map((p) =>
      p.id === myPlayerId ? { ...p, displayName: cleaned } : p
    );
    playersRef.current = nextPlayers;
    setPlayers(nextPlayers);
    setEditingName(false);
    const renameLog = `✏️ ${myPlayer.displayName} changed username to ${cleaned}.`;
    pushLog(renameLog);
    broadcastSyncState(
      nextPlayers,
      activeTurnIdRef.current,
      turnRef.current,
      playerSeatsRef.current,
      pieceIconsRef.current,
      playerCountriesRef.current,
      diceVisualRef.current,
      renameLog
    );
  }

  // Load geo-fenced sponsors & connect Realtime 2-6 Player Deterministic Room Sync
  useEffect(() => {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "room_started", countryCode: myCountryCode, region: myCountry.region, professionId: initialPlayers[0]?.professionId }),
    }).catch(() => {});

    fetch(`/api/geo-sponsors?country=${encodeURIComponent(myCountryCode)}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.slots)) {
          const map: Record<string, ResolvedSponsorSlot> = {};
          for (const sl of d.slots) map[sl.id] = sl;
          setGeoSlots(map);
        }
      })
      .catch(() => {});

    const supabase = createClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`keyo_room:${roomCode}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        if (payload?.message) setChatMsgs((prev) => [...prev.slice(-40), payload as ChatMsg]);
      })
      .on("broadcast", { event: "turn_status" }, ({ payload }) => {
        if (payload?.senderId === myPlayerId) return;
        setRemoteStatus(payload?.text || null);
      })
      .on("broadcast", { event: "player_hello" }, ({ payload }) => {
        const incoming = payload?.player as PlayerState | undefined;
        if (!incoming || incoming.id === myPlayerId) return;

        const mergedSeats = {
          ...playerSeatsRef.current,
          [incoming.id]: typeof payload.seat === "number" ? payload.seat : 1,
        };
        const curPlayers = playersRef.current;
        const alreadyIn = curPlayers.some((p) => p.id === incoming.id);
        const rawMerged = alreadyIn
          ? curPlayers.map((p) => (p.id === incoming.id ? { ...p, displayName: incoming.displayName } : p))
          : [...curPlayers, incoming];
        const sortedPlayers = sortPlayersDeterministically(rawMerged, mergedSeats);
        const mergedIcons = { ...pieceIconsRef.current, [incoming.id]: payload.pieceIcon || "🦁" };
        const mergedCountries = { ...playerCountriesRef.current, [incoming.id]: payload.countryCode || "KE" };

        // Authoritative active turn: keep current active if valid & game started, else Seat 0 (first sorted player)
        const activeId = sortedPlayers.some((p) => p.id === activeTurnIdRef.current)
          ? (turnRef.current <= 1 ? sortedPlayers[0].id : activeTurnIdRef.current)
          : sortedPlayers[0].id;

        playersRef.current = sortedPlayers;
        playerSeatsRef.current = mergedSeats;
        pieceIconsRef.current = mergedIcons;
        playerCountriesRef.current = mergedCountries;
        activeTurnIdRef.current = activeId;

        setPlayers(sortedPlayers);
        setPlayerSeats(mergedSeats);
        setPieceIcons(mergedIcons);
        setPlayerCountries(mergedCountries);
        setActiveTurnPlayerId(activeId);

        if (!alreadyIn) {
          playSfx(soundOnRef.current, "hop");
          const joinMsg = `🤝 ${incoming.displayName} (${payload.countryCode || "AF"}) joined Room ${roomCode}!`;
          setLogs((prev) => [joinMsg, ...prev].slice(0, 35));
        }

        // Only the lowest-seat host replies with sync_state to prevent two-way race overrides!
        if (sortedPlayers[0]?.id === myPlayerId || mySeat === 0) {
          channel.send({
            type: "broadcast",
            event: "sync_state",
            payload: {
              senderId: myPlayerId,
              players: sortedPlayers,
              playerSeats: mergedSeats,
              pieceIcons: mergedIcons,
              playerCountries: mergedCountries,
              activeTurnPlayerId: activeId,
              turn: turnRef.current,
              diceVisual: diceVisualRef.current,
            },
          });
        }
      })
      .on("broadcast", { event: "sync_state" }, ({ payload }) => {
        if (!payload || payload.senderId === myPlayerId) return;
        if (!Array.isArray(payload.players) || payload.players.length === 0) return;

        const wasMyTurn = activeTurnIdRef.current === myPlayerId;
        const nextSeats: Record<string, number> = {
          ...playerSeatsRef.current,
          ...(payload.playerSeats || {}),
          [myPlayerId]: mySeat,
        };
        let nextPlayers: PlayerState[] = payload.players;
        const hasMe = nextPlayers.some((p) => p.id === myPlayerId);
        if (!hasMe) {
          const meState = playersRef.current.find((p) => p.id === myPlayerId) || initialPlayers[0];
          nextPlayers = [...nextPlayers, meState];
        }
        nextPlayers = sortPlayersDeterministically(nextPlayers, nextSeats);

        const nextIcons = { ...pieceIconsRef.current, ...(payload.pieceIcons || {}), [myPlayerId]: myPieceIcon };
        const nextCountries = { ...playerCountriesRef.current, ...(payload.playerCountries || {}), [myPlayerId]: myCountryCode };
        const nextActiveId =
          typeof payload.activeTurnPlayerId === "string" && nextPlayers.some((p) => p.id === payload.activeTurnPlayerId)
            ? payload.activeTurnPlayerId
            : nextPlayers[0].id;
        const nextTurnNum = typeof payload.turn === "number" ? payload.turn : turnRef.current;

        playersRef.current = nextPlayers;
        playerSeatsRef.current = nextSeats;
        pieceIconsRef.current = nextIcons;
        playerCountriesRef.current = nextCountries;
        activeTurnIdRef.current = nextActiveId;
        turnRef.current = nextTurnNum;

        setPlayers(nextPlayers);
        setPlayerSeats(nextSeats);
        setPieceIcons(nextIcons);
        setPlayerCountries(nextCountries);
        setActiveTurnPlayerId(nextActiveId);
        setTurn(nextTurnNum);
        if (payload.diceVisual) {
          diceVisualRef.current = payload.diceVisual;
          setDiceVisual(payload.diceVisual);
        }
        setRemoteStatus(null);

        if (payload.lastLog) {
          setLogs((prev) => [payload.lastLog, ...prev].slice(0, 35));
        }

        if (!wasMyTurn && nextActiveId === myPlayerId) {
          playSfx(soundOnRef.current, "payday");
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          const sendHello = () => {
            const meNow = playersRef.current.find((p) => p.id === myPlayerId) || initialPlayers[0];
            channel.send({
              type: "broadcast",
              event: "player_hello",
              payload: {
                player: meNow,
                pieceIcon: myPieceIcon,
                countryCode: myCountryCode,
                seat: mySeat,
              },
            });
          };
          sendHello();
          setTimeout(() => {
            if (playersRef.current.length <= 1) sendHello();
          }, 1200);
        }
      });

    broadcastRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      broadcastRef.current = null;
    };
  }, [roomCode, myCountryCode, myPlayerId, myPieceIcon, mySeat]);

  // Automatic AI Rival Turn Runner (only runs for bot_ players)
  useEffect(() => {
    if (!withBots || modal || isAnimating || myPlayer.isWinner) return;
    const bot = players.find((p) => p.id === activeTurnPlayerId);
    if (!bot || !bot.id.startsWith("bot_")) return;

    const timer = setTimeout(() => {
      const r = applyRoll(bot, bot.track === "outer" ? 2 : 1);
      let nextBot = r.next;
      if (r.landedSpace.type === "opportunity") {
        const { deal } = drawSmallDeal();
        if (nextBot.cash >= deal.down) {
          nextBot = buyDealWithOptionalLoan(nextBot, deal, bankBrand);
          pushLog(`${bot.displayName} bought ${deal.title} (+${formatMoney(deal.cashflow)}/mo)!`);
        } else {
          pushLog(`${bot.displayName} rolled ${r.dice.join("+")} and passed on a deal.`);
        }
      } else {
        pushLog(`${bot.displayName} rolled ${r.dice.join("+")} → ${r.landedSpace.label}.`);
      }
      const prog = evaluateProgression(nextBot);
      const nextPlayers = playersRef.current.map((p) => (p.id === bot.id ? prog.next : p));
      const curIdx = nextPlayers.findIndex((p) => p.id === bot.id);
      const nextActiveId = nextPlayers[(curIdx + 1) % nextPlayers.length].id;
      playersRef.current = nextPlayers;
      activeTurnIdRef.current = nextActiveId;
      setPlayers(nextPlayers);
      setActiveTurnPlayerId(nextActiveId);
    }, 950);

    return () => clearTimeout(timer);
  }, [activeTurnPlayerId, withBots, modal, isAnimating, players, bankBrand, myPlayer.isWinner]);

  const prof = PROFESSIONS.find((p) => p.id === myPlayer.professionId) ?? PROFESSIONS[0];
  const dream = DREAMS.find((d) => d.id === myPlayer.dreamId) ?? DREAMS[0];
  const baseFin = computeFinances(myPlayer);

  const macroAdjustedPassive = myPlayer.assets.reduce((sum, a) => {
    const mult = activeMacro.cashflowMultiplier(a.assetType, myPlayer.insured, coopMember);
    return sum + Math.round(a.cashflow * mult);
  }, 0);
  const extraShieldCost = (agronomistPlan ? 3500 : 0) + (coopMember ? 3000 : 0);
  const totalExpenses = baseFin.totalExpenses + extraShieldCost;
  const totalIncome = myPlayer.salary + macroAdjustedPassive;
  const monthlyCashFlow = totalIncome - totalExpenses;

  function flashCash(delta: number) {
    if (!delta) return;
    setCashPulse(`${delta > 0 ? "+" : ""}${formatMoney(delta)}`);
    setTimeout(() => setCashPulse(null), 2200);
  }

  function pushLog(msg: string) {
    setLogs((prev) => [`T${turnRef.current}: ${msg}`, ...prev].slice(0, 35));
  }

  function commitPlayer(updated: PlayerState, advanceTurn = false, syncLog?: string) {
    const prevMe = playersRef.current.find((p) => p.id === myPlayerId) || myPlayer;
    const delta = updated.cash - prevMe.cash;
    if (delta !== 0) flashCash(delta);
    const prog = evaluateProgression(updated);
    const nextPlayers = playersRef.current.map((p) => (p.id === myPlayerId ? prog.next : p));
    const curIdx = Math.max(0, nextPlayers.findIndex((p) => p.id === activeTurnIdRef.current));
    const nextActiveId = advanceTurn
      ? nextPlayers[(curIdx + 1) % Math.max(1, nextPlayers.length)].id
      : activeTurnIdRef.current;
    const nextTurnNum = advanceTurn ? turnRef.current + 1 : turnRef.current;

    playersRef.current = nextPlayers;
    activeTurnIdRef.current = nextActiveId;
    turnRef.current = nextTurnNum;
    setPlayers(nextPlayers);
    if (advanceTurn) {
      setActiveTurnPlayerId(nextActiveId);
      setTurn(nextTurnNum);
      broadcastTurnStatus(null);
    }
    broadcastSyncState(
      nextPlayers,
      nextActiveId,
      nextTurnNum,
      playerSeatsRef.current,
      pieceIconsRef.current,
      playerCountriesRef.current,
      diceVisualRef.current,
      syncLog
    );

    if (prog.promotedToFastTrack) {
      playSfx(soundOn, "win");
      pushLog(`🎉 ESCAPED SUBSISTENCE TRAP! Entered Agri-Tycoon Fast Track with ${formatMoney(prog.next.ftBaseIncome)} KEYO Day income!`);
    } else if (prog.wonByCashflow) {
      playSfx(soundOn, "win");
      pushLog(`🏆 VICTORY! Added +${formatMoney(prog.next.ftAddedIncome)} Fast Track cash flow!`);
    }
  }

  function forceSkipTurn() {
    if (playersRef.current.length <= 1) return;
    const curIdx = Math.max(0, playersRef.current.findIndex((p) => p.id === activeTurnIdRef.current));
    const skipped = playersRef.current[curIdx];
    const nextActiveId = playersRef.current[(curIdx + 1) % playersRef.current.length].id;
    activeTurnIdRef.current = nextActiveId;
    setActiveTurnPlayerId(nextActiveId);
    setRemoteStatus(null);
    const msg = `⏭️ Skipped ${skipped?.displayName || "inactive player"}'s turn.`;
    pushLog(msg);
    broadcastSyncState(
      playersRef.current,
      nextActiveId,
      turnRef.current,
      playerSeatsRef.current,
      pieceIconsRef.current,
      playerCountriesRef.current,
      diceVisualRef.current,
      msg
    );
  }

  // Animated Dice Tumble + Step-by-Step Token Hops!
  function handleRoll(diceCount: 1 | 2) {
    if (myPlayer.isWinner || modal || !isMyTurn || isAnimating) return;
    setIsAnimating(true);
    setShowCoach(false);
    playSfx(soundOn, "dice");
    broadcastTurnStatus(`🎲 ${myPlayer.displayName} is rolling the dice...`);

    const res = applyRoll(myPlayer, diceCount);
    const steps = res.dice.reduce((a, b) => a + b, 0);
    const spaces = myPlayer.track === "inner" ? INNER_SPACES : OUTER_SPACES;

    // Quick dice tumble frames
    let tumble = 0;
    const tumbleInt = setInterval(() => {
      tumble += 1;
      const r1 = DICE_FACES[Math.floor(Math.random() * 6)];
      const r2 = res.dice.length === 2 ? ` ${DICE_FACES[Math.floor(Math.random() * 6)]}` : "";
      setDiceVisual(`${r1}${r2}`);
      if (tumble >= 6) {
        clearInterval(tumbleInt);
        const f1 = DICE_FACES[res.dice[0] - 1];
        const f2 = res.dice.length === 2 ? ` + ${DICE_FACES[res.dice[1] - 1]}` : "";
        const dv = `${f1}${f2} (${steps})`; diceVisualRef.current = dv; setDiceVisual(dv);

        // Animate step-by-step hops
        let hop = 0;
        const hopInt = setInterval(() => {
          hop += 1;
          playSfx(soundOn, "hop");
          const tempPos = (myPlayer.boardPosition + hop) % spaces.length;
          const stepped = playersRef.current.map((p) => (p.id === myPlayerId ? { ...p, boardPosition: tempPos } : p));
          playersRef.current = stepped;
          setPlayers(stepped);
          if (hop >= steps) {
            clearInterval(hopInt);
            setIsAnimating(false);
            finishLanding(res);
          }
        }, 115);
      }
    }, 55);
  }

  function finishLanding(res: ReturnType<typeof applyRoll>) {
    if (res.passedPayday) {
      playSfx(soundOn, "payday");
      const adjustedPay = myPlayer.track === "outer" ? myPlayer.ftBaseIncome + myPlayer.ftAddedIncome : monthlyCashFlow;
      res.next.cash = myPlayer.cash + adjustedPay;
      pushLog(`${myPlayer.track === "outer" ? "KEYO Harvest Day" : "Harvest Payday"} (${activeMacro.seasonLabel}): +${formatMoney(adjustedPay)}`);
    }

    const sp = res.landedSpace;
    const needsModal = ["opportunity", "doodad", "market", "downsized", "audit", "baby", "ft_deal", "ft_dream"].includes(sp.type);
    if (needsModal) {
      broadcastTurnStatus(`🃏 ${myPlayer.displayName} landed on ${sp.label} and is deciding...`);
    }
    commitPlayer(
      res.next,
      !needsModal,
      `${myPlayer.displayName} rolled ${res.dice.join("+")} → ${sp.label}`
    );

    if (sp.type === "opportunity") {
      setModal({ kind: "opportunity_choice" });
    } else if (sp.type === "downsized" || sp.type === "audit") {
      playSfx(soundOn, "shock");
      const crisis = drawCrisisCard();
      setModal({ kind: "crisis", crisis, nextState: res.next });
    } else if (sp.type === "doodad") {
      playSfx(soundOn, "shock");
      const dd = drawDoodadCard();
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
      const mc = drawMarketCard();
      if (mc.type === "shock" && mc.amount) {
        playSfx(soundOn, "shock");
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
        playSfx(soundOn, "payday");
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
              playSfx(soundOn, "payday");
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
      const fd = drawFtDeal();
      const canBuy = res.next.cash >= fd.cost;
      setModal({
        kind: "info",
        title: `Fast Track Deal: ${fd.title}`,
        body: `${fd.desc} Cost: ${formatMoney(fd.cost)} | Fast Track Flow: +${formatMoney(fd.cashflow)}.`,
        actionLabel: canBuy ? `Invest ${formatMoney(fd.cost)}` : "Continue",
        onConfirm: () => {
          if (canBuy) {
            playSfx(soundOn, "buy");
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
        title: canWin ? `🏆 Your Dream: ${dream.name}` : "Outer Track Dream Tile",
        body: canWin ? `You landed on your Dream with enough capital (${formatMoney(dream.cost)})!` : "Keep building capital to claim your Dream!",
        actionLabel: canWin ? "Buy Dream & WIN KEYO!" : "Continue",
        onConfirm: () => {
          if (canWin) {
            playSfx(soundOn, "win");
            commitPlayer({ ...res.next, cash: res.next.cash - dream.cost, isWinner: true }, true);
            pushLog(`🏆 VICTORY! Purchased Dream: ${dream.name}!`);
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
    playSfx(soundOn, "payday");
    commitPlayer({ ...myPlayer, cash: myPlayer.cash + netProfit });
    pushLog(`AfCFTA Export (${myCountry.code}→${corridor.dest.code}): Shipped ${selectedExport} via ${opt.mode.toUpperCase()} (${usePapss ? "PAPSS" : "USD Wire"}), net +${formatMoney(netProfit)}!`);
    setTradeOpen(false);
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    const msg: ChatMsg = { id: `m_${Date.now()}`, sender_name: `${myPlayer.displayName} (${myCountry.code})`, message: text };
    setChatMsgs((prev) => [...prev.slice(-40), msg]);
    if (broadcastRef.current) {
      broadcastRef.current.send({ type: "broadcast", event: "chat", payload: msg });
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
    playSfx(soundOn, "buy");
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
    playSfx(soundOn, "payday");
    commitPlayer({ ...myPlayer, cash: myPlayer.cash - liab.balance, liabilities: myPlayer.liabilities.filter((l) => l.id !== id) });
    pushLog(`Paid off ${liab.name} (${formatMoney(liab.balance)}).`);
  }

  const pct =
    myPlayer.track === "inner"
      ? Math.min(100, Math.round((macroAdjustedPassive / Math.max(1, totalExpenses)) * 100))
      : Math.min(100, Math.round((myPlayer.ftAddedIncome / FAST_TRACK_WIN_INCREMENT) * 100));

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 pb-24 md:pb-8 space-y-4">
      {/* First-Turn Dismissible Guided Coach */}
      {showCoach && (
        <div className="rounded-2xl bg-gradient-to-r from-[#052017] to-[#0b3b2c] text-white p-4 border-2 border-[#d4a23a]/60 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md">
          <div className="space-y-1">
            <div className="font-black text-[#f3d27a] uppercase tracking-wider">Quick Guide — How to Win KEYO in 3 Steps</div>
            <div className="text-emerald-100">
              <strong>1. Roll Dice</strong> to move &amp; collect paydays &rarr; <strong>2. Buy Agribusiness Deals</strong> until your <em>Passive Income</em> beats your <em>Total Expenses</em> &rarr; <strong>3. Hit the Fast Track</strong> &amp; buy your Dream!
            </div>
          </div>
          <button type="button" onClick={() => setShowCoach(false)} className="px-3 py-1.5 rounded-lg bg-[#d4a23a] text-[#052017] font-extrabold">
            Got It!
          </button>
        </div>
      )}

      {/* Top HUD */}
      <div className="bg-[#052017] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-[#d4a23a]/35">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {editingName ? (
              <form onSubmit={handleSaveUsername} className="inline-flex items-center gap-1.5">
                <span className="text-lg">{myPieceIcon}</span>
                <input
                  type="text"
                  autoFocus
                  maxLength={24}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter username..."
                  className="px-2.5 py-1 rounded-lg bg-white text-[#052017] text-xs font-bold w-36"
                />
                <button type="submit" className="px-2.5 py-1 rounded-lg bg-[#d4a23a] text-[#052017] text-xs font-extrabold">
                  Save
                </button>
                <button type="button" onClick={() => setEditingName(false)} className="px-2 py-1 rounded-lg bg-white/15 text-xs">
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <span className="font-extrabold text-base sm:text-lg">{myPieceIcon} {myPlayer.displayName} — {prof.name}</span>
                <button
                  type="button"
                  onClick={() => { setNameDraft(myPlayer.displayName); setEditingName(true); }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 hover:bg-white/25 text-[#f3d27a]"
                  title="Change your username"
                >
                  ✏️ Edit Name
                </button>
              </>
            )}
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-amber-200">{myPieceName}</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#d4a23a] text-[#052017]">
              {myCountry.name}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/15">Room {roomCode}</span>
            <button type="button" onClick={copyInviteCode} className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c2592c] hover:brightness-110">
              {copied ? "Copied!" : "Copy Invite"}
            </button>
          </div>
          <div className="text-xs text-emerald-200 mt-0.5">
            Dream: <strong>{dream.name}</strong> &bull; Turn {turn}
            {cashPulse && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400 text-[#052017] font-black">{cashPulse}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setSoundOn((v) => !v)} className="px-3 py-2 rounded-xl bg-white/10 text-xs font-bold">
            {soundOn ? "🔊 Sound" : "🔇 Muted"}
          </button>
          <button type="button" onClick={() => setTradeOpen(true)} className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white text-xs font-extrabold shadow">
            AfCFTA Trade Desk
          </button>
          <button type="button" onClick={() => setBankOpen(true)} className="px-3.5 py-2 rounded-xl bg-[#0b3b2c] border border-[#d4a23a]/40 text-[#f3d27a] text-xs font-bold">
            {bankBrand} Desk
          </button>
        </div>
      </div>

      <GlobalOnlineBar myName={myPlayer.displayName} myCountryCode={myCountryCode} myRoomCode={roomCode} />

      {/* Live Season & Macro World Ticker */}
      <div className="bg-amber-50 border border-[#d4a23a]/50 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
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

      {/* Live Multiplayer / Turn Order Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold uppercase text-slate-500 mr-1">
            {players.length > 1 ? `Players (${players.length}):` : "Room Status:"}
          </span>
          {players.map((p, idx) => {
            const active = p.id === activePlayer.id;
            const isMe = p.id === myPlayerId;
            const pf = computeFinances(p);
            const icon = pieceIcons[p.id] || "🦁";
            const cCode = playerCountries[p.id] || "";
            return (
              <div
                key={p.id}
                className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 transition ${
                  active
                    ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a] font-bold text-[#052017]"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <span>{icon}</span>
                <span>
                  {active ? "▶ " : ""}
                  {p.displayName}
                  {isMe ? " (You)" : ""}
                  {cCode ? ` [${cCode}]` : ""}
                </span>
                <span className="text-emerald-800 font-bold">{formatMoney(p.cash)}</span>
                <span className="text-[10px] text-slate-500">Passive: {formatMoney(pf.passiveIncome)}</span>
                {active && (
                  <span className="px-1.5 py-0.5 rounded bg-[#052017] text-[#f3d27a] text-[9px] font-black uppercase">
                    Turn
                  </span>
                )}
              </div>
            );
          })}
          {players.length === 1 && !withBots && (
            <span className="text-slate-500 italic">
              Waiting for friends to join Room <strong>{roomCode}</strong> (share code above) — you can start rolling anytime!
            </span>
          )}
        </div>
        {players.length > 1 && !isMyTurn && !activePlayer.id.startsWith("bot_") && (
          <button
            type="button"
            onClick={forceSkipTurn}
            className="px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
            title="Use if the active player disconnected"
          >
            Skip Turn &rarr;
          </button>
        )}
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-sm space-y-3">
            {/* Unmistakable Active Turn Banner */}
            <div
              className={`rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold transition ${
                myPlayer.isWinner
                  ? "bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white"
                  : isMyTurn
                  ? "bg-gradient-to-r from-[#052017] to-[#0b3b2c] text-white border-2 border-[#d4a23a]"
                  : "bg-amber-50 text-[#052017] border-2 border-[#d4a23a]/70"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${isMyTurn ? "bg-emerald-400 animate-pulse" : "bg-amber-500"}`} />
                <span className="text-sm font-black">
                  {myPlayer.isWinner
                    ? "🏆 You Won KEYO!"
                    : isMyTurn
                    ? `YOUR TURN — ${myPlayer.displayName}`
                    : `WAITING FOR ${activePlayer.displayName.toUpperCase()}`}
                </span>
              </div>
              <span className={isMyTurn ? "text-[#f3d27a]" : "text-slate-600"}>
                {myPlayer.isWinner
                  ? "Champion of African Agribusiness"
                  : isMyTurn
                  ? modal
                    ? "Complete your card decision"
                    : "Roll the dice below to move"
                  : remoteStatus || `It is ${activePlayer.displayName}'s turn to play...`}
              </span>
            </div>

            <KeyoBoardCanvas players={players} activePlayerId={activePlayer.id} bankBrand={bankBrand} pieceIcons={pieceIcons} />

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/50 font-black text-lg text-[#052017] min-w-[84px] text-center">
                  {diceVisual}
                </div>
                <div className="text-xs text-slate-600">
                  <div className="font-bold text-slate-900 text-sm">
                    {myPlayer.isWinner
                      ? "🏆 Champion!"
                      : isMyTurn
                      ? "🟢 Your Turn — Roll Now!"
                      : `⏳ ${activePlayer.displayName}'s Turn`}
                  </div>
                  <div>{myPlayer.track === "outer" ? "Agri-Tycoon Fast Track" : "Subsistence Value Chain"}</div>
                </div>
              </div>
              <button
                type="button"
                disabled={myPlayer.isWinner || Boolean(modal) || !isMyTurn}
                onClick={() => handleRoll(myPlayer.track === "outer" ? 2 : 1)}
                className={`px-6 py-2.5 rounded-xl font-extrabold text-sm shadow transition ${
                  isMyTurn && !modal && !myPlayer.isWinner
                    ? "bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white hover:brightness-110"
                    : "bg-slate-200 text-slate-500 cursor-not-allowed shadow-none"
                }`}
              >
                {isAnimating
                  ? "Rolling..."
                  : !isMyTurn
                  ? `⏳ ${activePlayer.displayName.split(" ")[0]}'s Turn`
                  : modal
                  ? "Finish Card..."
                  : myPlayer.track === "outer"
                  ? "🎲 Roll 2 Dice"
                  : "🎲 Roll Dice"}
              </button>
            </div>
          </div>

          {/* Tabletop Card Deck Stacks */}
          <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
            <div className="rounded-xl bg-emerald-800 text-white p-2 border-2 border-[#f3d27a] shadow">
              <div className="text-sm">🌱</div><div className="font-black uppercase">Small</div><div className="text-emerald-200">28</div>
            </div>
            <div className="rounded-xl bg-amber-600 text-white p-2 border-2 border-[#f3d27a] shadow">
              <div className="text-sm">🚜</div><div className="font-black uppercase">Big</div><div className="text-amber-100">22</div>
            </div>
            <div className="rounded-xl bg-sky-700 text-white p-2 border-2 border-[#f3d27a] shadow">
              <div className="text-sm">🌍</div><div className="font-black uppercase">Market</div><div className="text-sky-100">18</div>
            </div>
            <div className="rounded-xl bg-[#c2592c] text-white p-2 border-2 border-[#f3d27a] shadow">
              <div className="text-sm">⚡</div><div className="font-black uppercase">Crises</div><div className="text-orange-100">Live</div>
            </div>
            <div className="rounded-xl bg-rose-600 text-white p-2 border-2 border-[#f3d27a] shadow">
              <div className="text-sm">😅</div><div className="font-black uppercase">Doodad</div><div className="text-rose-100">12</div>
            </div>
          </div>
        </div>

        {/* Right / Mobile Tabbed Panel: Finances | Assets & Shields | Chat */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-1.5 grid grid-cols-3 gap-1 text-xs font-extrabold shadow-sm">
            <button type="button" onClick={() => setActiveTab("finances")} className={`py-2 rounded-xl transition ${activeTab === "finances" ? "bg-[#052017] text-[#f3d27a]" : "text-slate-600 hover:bg-slate-100"}`}>
              Finances
            </button>
            <button type="button" onClick={() => setActiveTab("assets")} className={`py-2 rounded-xl transition ${activeTab === "assets" ? "bg-[#052017] text-[#f3d27a]" : "text-slate-600 hover:bg-slate-100"}`}>
              Assets &amp; Shields ({myPlayer.assets.length})
            </button>
            <button type="button" onClick={() => setActiveTab("chat")} className={`py-2 rounded-xl transition ${activeTab === "chat" ? "bg-[#052017] text-[#f3d27a]" : "text-slate-600 hover:bg-slate-100"}`}>
              Chat &amp; Log
            </button>
          </div>

          {activeTab === "finances" && (
            <div className="space-y-4">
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
                    <div className="h-full bg-gradient-to-r from-[#0b3b2c] via-[#d4a23a] to-[#c2592c] transition-all duration-500" style={{ width: `${pct}%` }} />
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

              {/* Geo-Fenced Sponsor Spotlight Card */}
              <div className="rounded-2xl bg-[#052017] text-white p-4 border border-[#d4a23a]/50 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#f3d27a]">
                    {bankSlot?.isSponsored ? `Official ${myCountry.name} Banking Partner` : `${myCountry.name} Banking Slot — Open Bid`}
                  </span>
                  <span className="font-extrabold text-white">{bankBrand}</span>
                </div>
                {bankSlot?.adHeadline && <div className="font-bold text-amber-200">{bankSlot.adHeadline}</div>}
                <p className="text-emerald-100/85">
                  {bankSlot?.adDescription || `Finance agribusiness machinery, dairy, and export LPOs inside KEYO.`}
                </p>
                {bankSlot?.ctaUrl ? (
                  <a href={bankSlot.ctaUrl} target="_blank" rel="noreferrer" className="inline-block text-[#f3d27a] font-bold underline pt-1">
                    Explore {bankBrand} Products &rarr;
                  </a>
                ) : (
                  <Link href="/partners" className="inline-block text-[#f3d27a] font-bold underline pt-1">
                    Claim this {myCountry.name} slot for your brand &rarr;
                  </Link>
                )}
              </div>
            </div>
          )}

          {activeTab === "assets" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <h2 className="font-extrabold uppercase text-slate-500">Value-Chain Shields</h2>
                <div className="grid grid-cols-1 gap-2">
                  <button type="button" onClick={() => commitPlayer({ ...myPlayer, insured: myPlayer.professionId === "insurer" ? true : !myPlayer.insured })} className={`p-2.5 rounded-xl font-bold border text-left flex justify-between ${myPlayer.insured ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}>
                    <span>{insBrand}</span><span>{myPlayer.insured ? "ON" : "OFF"}</span>
                  </button>
                  <button type="button" onClick={() => commitPlayer({ ...myPlayer, legalRetainer: myPlayer.professionId === "lawyer" ? true : !myPlayer.legalRetainer })} className={`p-2.5 rounded-xl font-bold border text-left flex justify-between ${myPlayer.legalRetainer ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}>
                    <span>{legalBrand}</span><span>{myPlayer.legalRetainer ? "ON" : "OFF"}</span>
                  </button>
                  <button type="button" onClick={() => setAgronomistPlan((v) => !v)} className={`p-2.5 rounded-xl font-bold border text-left flex justify-between ${agronomistPlan ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}>
                    <span>{agrovetBrand}</span><span>{agronomistPlan ? "ON" : "OFF"}</span>
                  </button>
                  <button type="button" onClick={() => setCoopMember((v) => !v)} className={`p-2.5 rounded-xl font-bold border text-left flex justify-between ${coopMember ? "bg-[#052017] text-[#f3d27a]" : "bg-slate-50 text-slate-700"}`}>
                    <span>Cooperative / SACCO Bulk Shield</span><span>{coopMember ? "ON" : "OFF"}</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <h2 className="font-extrabold uppercase text-slate-500">Your Agribusiness Assets ({myPlayer.assets.length})</h2>
                {myPlayer.assets.length === 0 ? (
                  <div className="text-slate-400 italic">Land on Opportunity tiles to build passive income!</div>
                ) : (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {myPlayer.assets.map((a) => (
                      <div key={a.id} className="flex justify-between p-2 rounded-xl bg-emerald-50">
                        <span className="font-bold text-slate-900">{a.title}</span>
                        <span className="font-extrabold text-emerald-800">+{formatMoney(a.cashflow)}/mo</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "chat" && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
                <h2 className="font-extrabold uppercase text-slate-500">Live Room Chat</h2>
                <div className="space-y-1.5 max-h-40 overflow-y-auto bg-slate-50 rounded-xl p-2.5">
                  {chatMsgs.length === 0 ? (
                    <div className="text-slate-400 italic">Negotiate AfCFTA trades with players across Africa...</div>
                  ) : (
                    chatMsgs.map((m) => (
                      <div key={m.id}><strong className="text-[#052017]">{m.sender_name}:</strong> {m.message}</div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Message room..." className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
                  <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">Send</button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="text-xs font-extrabold uppercase text-slate-500 mb-2">Turn Activity Log</h2>
                <div className="space-y-1 max-h-44 overflow-y-auto text-xs text-slate-700">
                  {logs.map((l, i) => <div key={i} className="py-0.5 border-b border-slate-50">{l}</div>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#052017] text-white border-t-2 border-[#d4a23a] px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xl">
        <div className="text-xs leading-tight">
          <div className="font-black text-[#f3d27a]">{formatMoney(myPlayer.cash)}</div>
          <div className="text-[10px] text-emerald-200">Freedom: {pct}%</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setTradeOpen(true)} className="px-2.5 py-2 rounded-xl bg-white/15 text-[11px] font-bold">Trade</button>
          <button type="button" onClick={() => setBankOpen(true)} className="px-2.5 py-2 rounded-xl bg-white/15 text-[11px] font-bold">Bank</button>
          <button
            type="button"
            disabled={myPlayer.isWinner || Boolean(modal) || !isMyTurn}
            onClick={() => handleRoll(myPlayer.track === "outer" ? 2 : 1)}
            className={`px-4 py-2 rounded-xl font-black text-xs ${
              isMyTurn && !modal && !myPlayer.isWinner
                ? "bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white"
                : "bg-white/15 text-slate-300 cursor-not-allowed"
            }`}
          >
            {isAnimating ? "..." : !isMyTurn ? `⏳ Wait` : "🎲 Roll"}
          </button>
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
                            hasShield ? "border-[#052017] bg-[#f8f4ec] hover:bg-emerald-50" : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          <div className="font-extrabold flex justify-between">
                            <span>{ch.label}</span>
                            <span>{ch.costKes === 0 ? "FREE" : `-${formatMoney(ch.costKes)}`}</span>
                          </div>
                          <div className="text-[11px] mt-0.5">
                            {hasShield ? ch.outcomeNote : `Activate "${ch.shieldRequired}" shield in Assets & Shields tab.`}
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
                  <button type="button" onClick={() => { const d = drawSmallDeal(); setModal({ kind: "deal", deal: d.deal, deckTag: d.tag }); }} className="px-4 py-2 rounded-xl bg-[#052017] text-[#f3d27a] text-xs font-bold">🌱 Small Deal</button>
                  <button type="button" onClick={() => { const d = drawBigDeal(); setModal({ kind: "deal", deal: d.deal, deckTag: d.tag }); }} className="px-4 py-2 rounded-xl bg-[#c2592c] text-white text-xs font-extrabold">🚜 Big Deal</button>
                </div>
              </>
            )}

            {modal.kind === "deal" && (
              <>
                <div className="bg-[#052017] text-white px-5 py-4 flex items-center gap-3">
                  {resolveDealPartner(modal.deal).logo && (
                    <img src={resolveDealPartner(modal.deal).logo} alt="Sponsor" className="w-10 h-10 rounded-lg object-cover border border-[#d4a23a]/60 bg-white" />
                  )}
                  <div>
                    <div className="text-[11px] text-[#f3d27a] font-bold uppercase">{resolveDealPartner(modal.deal).label}</div>
                    <div className="font-black text-base">{modal.deal.title}</div>{modal.deckTag && <div className="text-[10px] text-emerald-200 font-semibold mt-0.5">{modal.deckTag}</div>}
                  </div>
                </div>
                <div className="p-5 text-sm text-slate-700 space-y-3">
                  {resolveDealPartner(modal.deal).image && (
                    <img src={resolveDealPartner(modal.deal).image} alt="Partner Product" className="w-full h-36 object-cover rounded-xl border border-slate-200" />
                  )}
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
                      playSfx(soundOn, "buy");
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

      {/* AfCFTA 54-Country Cross-Border Trade Desk Modal */}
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
                  <div className="p-2.5 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/40 font-bold text-[#052017]">{myCountry.name} ({myCountry.currency})</div>
                  <select value={selectedExport} onChange={(e) => setSelectedExport(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold">
                    {myCountry.exports.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Destination African Country (53 Partners)</label>
                  <select value={destCode} onChange={(e) => setDestCode(e.target.value)} className="w-full rounded-xl border border-[#d4a23a] px-3 py-2.5 text-xs font-bold bg-white">
                    {AFRICAN_COUNTRIES.filter((c) => c.code !== myCountryCode).map((c) => (
                      <option key={c.code} value={c.code}>{c.name} ({c.region} — {c.currency})</option>
                    ))}
                  </select>
                  <div className="mt-2 text-[11px] text-emerald-900 font-medium"><strong>Tariff:</strong> {corridor.tariffFramework}</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-2">
                {corridor.options.map((opt) => (
                  <button
                    key={opt.mode}
                    type="button"
                    disabled={!opt.available}
                    onClick={() => setSelectedMode(opt.mode)}
                    className={`text-left p-3 rounded-xl border transition ${
                      !opt.available ? "border-rose-200 bg-rose-50/60 text-slate-500 cursor-not-allowed"
                        : selectedMode === opt.mode ? "border-[#052017] bg-emerald-50 ring-2 ring-[#d4a23a]" : "border-slate-200 bg-white"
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

              <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <div className="font-extrabold text-[#052017] mb-1">Export Requirements ({corridor.origin.name})</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">{corridor.exportDocs.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
                <div>
                  <div className="font-extrabold text-[#052017] mb-1">Import Requirements ({corridor.dest.name})</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">{corridor.importDocs.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 font-bold text-[#052017] cursor-pointer">
                  <input type="checkbox" checked={usePapss} onChange={(e) => setUsePapss(e.target.checked)} className="accent-[#052017]" />
                  <span>Settle via PAPSS Local-Currency Rail (1% fee vs 5% USD Wire)</span>
                </label>
                <button type="button" onClick={executeAfCftaTrade} className="px-5 py-2.5 rounded-xl bg-[#052017] text-[#f3d27a] font-extrabold text-xs">
                  Dispatch AfCFTA Consignment &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Geo-Fenced Bank Desk Modal with Live Client Ad Headline, Description & CTA */}
      {bankOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-[#052017] text-white px-5 py-4 flex justify-between items-center">
              <div>
                <div className="text-[11px] uppercase font-bold text-[#f3d27a]">
                  {bankSlot?.isSponsored ? `${myCountry.name} Official Partner` : `${myCountry.name} Banking Slot (Open Bid)`}
                </div>
                <div className="font-black text-base">{bankBrand} Agribusiness Desk</div>
              </div>
              <button type="button" onClick={() => setBankOpen(false)} className="text-lg font-bold">&times;</button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {(bankSlot?.adHeadline || bankSlot?.adDescription) && (
                <div className="rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/50 p-3.5 space-y-1">
                  <div className="flex items-center gap-3">
                    {bankSlot.brandLogoUrl && <img src={bankSlot.brandLogoUrl} alt={bankBrand} className="w-11 h-11 rounded-lg object-cover border bg-white" />}
                    {bankSlot.adHeadline && <div className="font-black text-[#052017] text-sm">{bankSlot.adHeadline}</div>}
                  </div>
                  {bankSlot.productImageUrl && <img src={bankSlot.productImageUrl} alt="Product" className="w-full h-36 object-cover rounded-xl border mt-2" />}
                  <p className="text-slate-700">{bankSlot.adDescription}</p>
                  {bankSlot.ctaUrl ? (
                    <a href={bankSlot.ctaUrl} target="_blank" rel="noreferrer" className="inline-block font-bold text-[#c2592c] underline">
                      Visit {bankBrand} &rarr;
                    </a>
                  ) : !bankSlot.isSponsored ? (
                    <Link href="/partners" className="inline-block font-bold text-[#c2592c] underline">
                      Brand this desk in {myCountry.name} &rarr;
                    </Link>
                  ) : null}
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <div className="font-extrabold text-[#052017]">Suggest or Comment on {bankBrand}&apos;s Products</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={fbText}
                    onChange={(e) => setFbText(e.target.value)}
                    placeholder={`Share feedback for ${bankBrand} (sent to sponsor dashboard)...`}
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!fbText.trim()) return;
                      const res = await fetch("/api/feedback", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          slotId: "bank",
                          countryCode: myCountryCode,
                          clientBrand: bankBrand,
                          playerName: myPlayer.displayName,
                          playerCountry: myCountryCode,
                          comment: fbText,
                        }),
                      });
                      if (res.ok) {
                        setFbText("");
                        setFbSent(`Sent to ${bankBrand}'s product feedback inbox!`);
                        setTimeout(() => setFbSent(null), 3000);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#c2592c] text-white font-bold text-xs"
                  >
                    Send
                  </button>
                </div>
                {fbSent && <div className="text-[11px] font-bold text-emerald-800">{fbSent}</div>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => borrowFromBank(50000)} className="p-3 rounded-xl bg-[#052017] text-[#f3d27a] font-bold">
                  Borrow KES 50,000 (+5k/mo)
                </button>
                <button type="button" onClick={() => borrowFromBank(200000)} className="p-3 rounded-xl bg-[#c2592c] text-white font-extrabold">
                  Borrow KES 200,000 (+20k/mo)
                </button>
              </div>

              <div className="space-y-2 max-h-44 overflow-y-auto">
                <div className="font-bold uppercase text-slate-500">Repay Liabilities</div>
                {myPlayer.liabilities.map((l) => (
                  <div key={l.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border">
                    <div>
                      <div className="font-bold">{l.name}</div>
                      <div className="text-slate-500">{formatMoney(l.balance)} &bull; {formatMoney(l.monthly)}/mo</div>
                    </div>
                    <button type="button" disabled={myPlayer.cash < l.balance} onClick={() => repayLiability(l.id)} className="px-3 py-1.5 rounded-lg bg-[#052017] text-[#f3d27a] font-bold disabled:bg-slate-200 disabled:text-slate-400">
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
