import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createPlayerState, generateRoomCode } from "@/lib/game/engine";

export async function POST(request: Request) {
  const body = await request.json();
  const { displayName = "Player 1", professionId = "poultry", dreamId = "d1", maxPlayers = 6 } = body ?? {};
  const roomCode = generateRoomCode();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ roomCode, mode: "local" });
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ roomCode, mode: "local" });
  }

  const { data: room, error: roomErr } = await supabase
    .from("game_rooms")
    .insert({
      room_code: roomCode,
      host_user_id: userData.user.id,
      max_players: Math.min(6, Math.max(1, Number(maxPlayers) || 6)),
      status: "active",
    })
    .select()
    .single();

  if (roomErr || !room) {
    return NextResponse.json({ error: roomErr?.message ?? "Failed to create room" }, { status: 500 });
  }

  const p = createPlayerState(userData.user.id, displayName, professionId, dreamId);
  await supabase.from("room_players").insert({
    room_id: room.id,
    user_id: userData.user.id,
    display_name: displayName,
    seat_index: 0,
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
  });

  return NextResponse.json({ roomCode: room.room_code, roomId: room.id, mode: "live" }, { status: 201 });
}
