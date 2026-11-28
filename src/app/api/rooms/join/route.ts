import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createPlayerState } from "@/lib/game/engine";

export async function POST(request: Request) {
  const body = await request.json();
  const { roomCode, displayName = "Player 2", professionId = "poultry", dreamId = "d1" } = body ?? {};
  const cleanedCode = String(roomCode || "").trim().toUpperCase();
  if (!cleanedCode) {
    return NextResponse.json({ error: "Room code is required." }, { status: 400 });
  }

  const fallbackGuestId = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ roomCode: cleanedCode, playerId: fallbackGuestId, seatIndex: 1, mode: "local" });
  }

  const { data: room } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("room_code", cleanedCode)
    .maybeSingle();

  // If the room was created as an instant guest Realtime room (not in DB), allow seamless Realtime join!
  if (!room) {
    return NextResponse.json({
      roomCode: cleanedCode,
      playerId: fallbackGuestId,
      seatIndex: 1,
      mode: "realtime_guest",
    });
  }

  const { data: existingPlayers } = await supabase
    .from("room_players")
    .select("seat_index")
    .eq("room_id", room.id);

  const count = existingPlayers?.length ?? 0;
  if (count >= (room.max_players || 6)) {
    return NextResponse.json({ error: "This room is already full (6 players max)." }, { status: 409 });
  }

  const { data: userData } = await supabase.auth.getUser();
  const p = createPlayerState(userData.user?.id || fallbackGuestId, displayName, professionId, dreamId);

  const { data: inserted, error } = await supabase
    .from("room_players")
    .insert({
      room_id: room.id,
      user_id: userData.user?.id ?? null,
      display_name: displayName,
      seat_index: count,
      profession_id: p.professionId,
      dream_id: p.dreamId,
      cash: p.cash,
      salary: p.salary,
      taxes: p.taxes,
      base_expenses: p.baseExpenses,
      child_cost: p.childCost,
      insured: p.insured,
      legal_retainer: p.legalRetainer,
      liabilities: p.liabilities,
    })
    .select()
    .single();

  if (error || !inserted) {
    // Fallback to Realtime guest join so players are never blocked
    return NextResponse.json({
      roomCode: cleanedCode,
      playerId: fallbackGuestId,
      seatIndex: Math.max(1, count),
      mode: "realtime_guest",
    });
  }

  return NextResponse.json({ roomCode: cleanedCode, playerId: inserted.id, seatIndex: count, mode: "live" });
}
