import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isValidAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN || "KEYO2026";
  return Boolean(pin && pin === expected);
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ clients: [], mode: "demo" });
  const { data } = await supabase
    .from("geo_sponsor_assignments")
    .select("*")
    .order("updated_at", { ascending: false });
  return NextResponse.json({ clients: data ?? [], mode: "live" });
}

export async function POST(request: Request) {
  const body = await request.json();
  const {
    pin,
    action = "upsert",
    slotId,
    countryCode = "KE",
    homeCountryCode = "KE",
    activeBrand,
    adHeadline = "",
    adDescription = "",
    ctaUrl = "",
    brandLogoUrl = "",
    productImageUrl = "",
    contractTermYears = 1,
    isActive = true,
  } = body ?? {};

  if (!isValidAdminPin(pin)) {
    return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ ok: true, mode: "demo" });

  if (action === "delete" && slotId && countryCode) {
    const { error } = await supabase
      .from("geo_sponsor_assignments")
      .delete()
      .eq("slot_id", slotId)
      .eq("country_code", countryCode);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (!slotId || !activeBrand) {
    return NextResponse.json({ error: "Slot and Client Brand Name are required." }, { status: 400 });
  }

  const years = Number(contractTermYears) === 3 ? 3 : 1;
  const now = new Date();
  const expires = new Date(now);
  expires.setFullYear(expires.getFullYear() + years);

  const { data, error } = await supabase
    .from("geo_sponsor_assignments")
    .upsert({
      slot_id: slotId,
      country_code: countryCode,
      home_country_code: homeCountryCode,
      active_brand: String(activeBrand).trim(),
      ad_headline: String(adHeadline).trim(),
      ad_description: String(adDescription).trim(),
      featured_products: String(adDescription).trim(),
      cta_url: String(ctaUrl).trim(),
      brand_logo_url: String(brandLogoUrl).trim(),
      product_image_url: String(productImageUrl).trim(),
      contract_term_years: years,
      starts_at: now.toISOString(),
      expires_at: expires.toISOString(),
      is_active: Boolean(isActive),
      updated_at: now.toISOString(),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ client: data, ok: true });
}
