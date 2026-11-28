"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getCountry } from "@/lib/game/africa_trade";

interface OnlineUser {
  presenceId: string;
  name: string;
  countryCode: string;
  region: string;
  roomCode: string | null;
  status: "lobby" | "playing";
}

interface IncomingInvite {
  fromName: string;
  fromCountry: string;
  roomCode: string;
}

interface Props {
  myName: string;
  myCountryCode: string;
  myRoomCode?: string | null;
}

export default function GlobalOnlineBar({ myName, myCountryCode, myRoomCode = null }: Props) {
  const router = useRouter();
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [inviteToast, setInviteToast] = useState<IncomingInvite | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const myIdRef = useRef<string>(`u_${Math.random().toString(36).slice(2, 10)}`);
  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof createClient>>["channel"]> | null>(null);

  const myCountry = getCountry(myCountryCode);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const myId = myIdRef.current;
    const channel = supabase.channel("keyo_global_presence", {
      config: { presence: { key: myId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<OnlineUser>();
        const list: OnlineUser[] = [];
        Object.values(state).forEach((entries) => {
          if (entries[0]) list.push(entries[0]);
        });
        setOnlineUsers(list);
      })
      .on("broadcast", { event: "room_invite" }, ({ payload }) => {
        if (payload?.targetId === myId && payload?.roomCode) {
          setInviteToast({
            fromName: payload.fromName || "A Player",
            fromCountry: payload.fromCountry || "KE",
            roomCode: payload.roomCode,
          });
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            presenceId: myId,
            name: myName || "Agri Investor",
            countryCode: myCountryCode || "KE",
            region: myCountry.region,
            roomCode: myRoomCode,
            status: myRoomCode ? "playing" : "lobby",
          });
        }
      });

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [myName, myCountryCode, myCountry.region, myRoomCode]);

  const totalOnline = Math.max(1, onlineUsers.length);
  const currentlyPlaying = onlineUsers.filter((u) => u.status === "playing").length || (myRoomCode ? 1 : 0);
  const regionCounts: Record<string, number> = {};
  const sourceList = onlineUsers.length > 0 ? onlineUsers : [{ presenceId: myIdRef.current, name: myName, countryCode: myCountryCode, region: myCountry.region, roomCode: myRoomCode, status: myRoomCode ? "playing" : "lobby" as const }];
  for (const u of sourceList) {
    const r = u.region || getCountry(u.countryCode).region;
    regionCounts[r] = (regionCounts[r] || 0) + 1;
  }

  const others = onlineUsers.filter((u) => u.presenceId !== myIdRef.current);

  function sendInvite(target: OnlineUser) {
    if (!channelRef.current || !myRoomCode) return;
    channelRef.current.send({
      type: "broadcast",
      event: "room_invite",
      payload: { targetId: target.presenceId, fromName: myName, fromCountry: myCountryCode, roomCode: myRoomCode },
    });
    setSentTo(target.name);
    setTimeout(() => setSentTo(null), 2500);
  }

  function joinPlayerRoom(roomCode: string) {
    const freshPid = `p_${roomCode}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    router.push(`/play/${roomCode}?country=${encodeURIComponent(myCountryCode)}&name=${encodeURIComponent(myName || "Player 2")}&seat=1&pid=${encodeURIComponent(freshPid)}`);
  }

  return (
    <div className="space-y-2">
      {inviteToast && (
        <div className="rounded-2xl bg-gradient-to-r from-[#d4a23a] to-[#c2592c] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg">
          <div>
            <strong>🌍 Live Invite:</strong> {inviteToast.fromName} ({getCountry(inviteToast.fromCountry).name}) invited you to Room <strong>{inviteToast.roomCode}</strong>!
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { const rc = inviteToast.roomCode; setInviteToast(null); joinPlayerRoom(rc); }} className="px-3.5 py-1.5 rounded-xl bg-[#052017] text-[#f3d27a] font-extrabold">Accept &amp; Join</button>
            <button type="button" onClick={() => setInviteToast(null)} className="px-2.5 py-1.5 rounded-xl bg-black/20 font-bold">Dismiss</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 shadow-sm text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-extrabold text-[#052017]">{totalOnline} Online Globally</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-900 font-bold text-[11px]">
              🎮 {currentlyPlaying} Playing Now
            </span>
            <div className="flex flex-wrap gap-1">
              {Object.entries(regionCounts).map(([reg, cnt]) => (
                <span key={reg} className="px-2 py-0.5 rounded-full bg-[#f8f4ec] border border-[#d4a23a]/30 text-[10px] font-bold text-[#052017]">
                  {reg} Africa: {cnt}
                </span>
              ))}
            </div>
            {sentTo && <span className="text-emerald-700 font-bold">• Invite sent to {sentTo}!</span>}
          </div>
          <button type="button" onClick={() => setExpanded((v) => !v)} className="text-[#c2592c] font-extrabold hover:underline">
            {expanded ? "Hide Players" : "Play With Online Players"}
          </button>
        </div>

        {expanded && (
          <div className="pt-2.5 border-t border-slate-100">
            {others.length === 0 ? (
              <div className="text-slate-500 italic">
                You&apos;re the first player connected right now—open KEYO on a second phone/browser or share your invite link to see live regional players appear!
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {others.map((u) => {
                  const c = getCountry(u.countryCode);
                  return (
                    <div key={u.presenceId} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#f8f4ec] border border-[#d4a23a]/30">
                      <div>
                        <div className="font-bold text-[#052017]">{u.name}</div>
                        <div className="text-[10px] text-slate-600">
                          {c.name} ({c.region}) &bull; {u.roomCode ? `Playing (Room ${u.roomCode})` : "In Lobby"}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        {u.roomCode && u.roomCode !== myRoomCode && (
                          <button type="button" onClick={() => joinPlayerRoom(u.roomCode!)} className="px-2.5 py-1 rounded-lg bg-[#052017] text-[#f3d27a] font-bold text-[11px]">Join</button>
                        )}
                        {myRoomCode && (
                          <button type="button" onClick={() => sendInvite(u)} className="px-2.5 py-1 rounded-lg bg-[#c2592c] text-white font-bold text-[11px]">Invite</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
