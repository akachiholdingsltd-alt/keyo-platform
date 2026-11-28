import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ feedback: [] });
  const { data } = await supabase
    .from("client_feedback")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  return NextResponse.json({ feedback: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { slotId = "bank", countryCode = "KE", clientBrand = "Keyo Bank", playerName = "Player", playerCountry = "KE", comment } = body ?? {};
  if (!comment || !String(comment).trim()) {
    return NextResponse.json({ error: "Please enter a comment or product suggestion." }, { status: 400 });
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ ok: true, mode: "demo" });

  const { data, error } = await supabase
    .from("client_feedback")
    .insert({
      slot_id: String(slotId),
      country_code: String(countryCode),
      client_brand: String(clientBrand),
      player_name: String(playerName).slice(0, 60),
      player_country: String(playerCountry),
      comment: String(comment).trim().slice(0, 500),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, item: data }, { status: 201 });
}
