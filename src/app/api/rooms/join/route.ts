import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createPlayerState } from "@/lib/game/engine";

export async function POST(request: Request) {
  const body = await request.json();
  const { roomCode, displayName = "Player", professionId = "poultry", dreamId = "d1" } = body ?? {};
  const cleanedCode = String(roomCode || "").trim().toUpperCase();
  if (!cleanedCode) {
    return NextResponse.json({ error: "Room code is required." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ roomCode: cleanedCode, mode: "local" });
  }

  const { data: room } = await supabase
    .from("game_rooms")
    .select("*")
    .eq("room_code", cleanedCode)
    .maybeSingle();

  if (!room) {
    return NextResponse.json({ error: "Room not found. Check the 6-character code." }, { status: 404 });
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
  const p = createPlayerState(userData.user?.id || `guest_${Date.now()}`, displayName, professionId, dreamId);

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

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ roomCode: cleanedCode, playerId: inserted.id, seatIndex: count, mode: "live" });
}
