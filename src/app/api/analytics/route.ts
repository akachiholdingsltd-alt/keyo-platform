import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { eventType, countryCode = "KE", region = "East", professionId = null, metadata = {} } = body ?? {};
    if (!eventType) return NextResponse.json({ ok: false }, { status: 400 });

    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json({ ok: true, mode: "demo" });

    await supabase.from("analytics_events").insert({
      event_type: String(eventType).slice(0, 64),
      country_code: String(countryCode).slice(0, 16),
      region: String(region).slice(0, 32),
      profession_id: professionId ? String(professionId).slice(0, 40) : null,
      metadata,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ totalEvents: 0, byEvent: {}, byCountry: {}, byRegion: {}, byProfession: {}, recent: [] });
  }
  const { data } = await supabase
    .from("analytics_events")
    .select("event_type, country_code, region, profession_id, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);

  const rows = data ?? [];
  const byEvent: Record<string, number> = {};
  const byCountry: Record<string, number> = {};
  const byRegion: Record<string, number> = {};
  const byProfession: Record<string, number> = {};

  for (const r of rows) {
    byEvent[r.event_type] = (byEvent[r.event_type] || 0) + 1;
    byCountry[r.country_code] = (byCountry[r.country_code] || 0) + 1;
    byRegion[r.region] = (byRegion[r.region] || 0) + 1;
    if (r.profession_id) byProfession[r.profession_id] = (byProfession[r.profession_id] || 0) + 1;
  }

  return NextResponse.json({
    totalEvents: rows.length,
    byEvent,
    byCountry,
    byRegion,
    byProfession,
    recent: rows.slice(0, 25),
  });
}
