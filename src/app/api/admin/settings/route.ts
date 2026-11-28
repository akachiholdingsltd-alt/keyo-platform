import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/game/data";

function isValidAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN || "KEYO2026";
  return Boolean(pin && pin === expected);
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ settings: DEFAULT_PLATFORM_SETTINGS, mode: "demo" });
  }
  const { data } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  return NextResponse.json({
    settings: data ?? DEFAULT_PLATFORM_SETTINGS,
    mode: "live",
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { pin, settings } = body ?? {};
  if (!isValidAdminPin(pin)) {
    return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ settings, mode: "demo" });
  }

  const payload = {
    id: "default",
    site_title: String(settings.site_title || "KEYO").trim(),
    announcement_text: String(settings.announcement_text || "").trim(),
    hero_badge: String(settings.hero_badge || "").trim(),
    hero_headline: String(settings.hero_headline || "").trim(),
    hero_subtext: String(settings.hero_subtext || "").trim(),
    community_fund_name: String(settings.community_fund_name || "KEYO Community Livelihoods Fund").trim(),
    community_impact_pct: Math.min(100, Math.max(0, Number(settings.community_impact_pct) || 10)),
    usd_exchange_rate: Math.max(1, Number(settings.usd_exchange_rate) || 129),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("platform_settings")
    .upsert(payload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ settings: data, mode: "live" });
}
