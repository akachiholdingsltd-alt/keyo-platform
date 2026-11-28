import { NextResponse } from "next/server";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { DEFAULT_SPONSOR_SLOTS } from "@/lib/game/data";
import { getLocalizedSlotPrice, normalizeCountryCode } from "@/lib/game/pricing";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const vercelGeo = request.headers.get("x-vercel-ip-country");
  const requested = searchParams.get("country");
  const countryCode = normalizeCountryCode(requested || vercelGeo || "KE");

  const supabase = createPublicSupabaseClient();
  const assignments: Record<
    string,
    {
      brand: string;
      scope: string;
      adHeadline: string;
      adDescription: string;
      ctaUrl: string;
      brandLogoUrl: string;
      productImageUrl: string;
      expiresAt: string | null;
      contractTermYears: number;
      lockedByExclusive: boolean;
    }
  > = {};

  if (supabase) {
    const nowIso = new Date().toISOString();
    const { data } = await supabase
      .from("geo_sponsor_assignments")
      .select("*")
      .in("country_code", [countryCode, "PAN_AFRICA", "CONTINENTAL_EXCLUSIVE"])
      .eq("is_active", true);

    const validRows = (data || []).filter((r) => !r.expires_at || r.expires_at > nowIso);

    // Priority 3: Pan-African Standard (visible in home/default country + every country with an available slot)
    for (const row of validRows.filter((r) => r.country_code === "PAN_AFRICA")) {
      assignments[row.slot_id] = {
        brand: row.active_brand,
        scope: "PAN_AFRICA",
        adHeadline: row.ad_headline || "",
        adDescription: row.ad_description || row.featured_products || "",
        ctaUrl: row.cta_url || "",
        brandLogoUrl: row.brand_logo_url || "",
        productImageUrl: row.product_image_url || "",
        expiresAt: row.expires_at || null,
        contractTermYears: row.contract_term_years || 1,
        lockedByExclusive: false,
      };
    }
    // Priority 2: National country winner
    for (const row of validRows.filter((r) => r.country_code === countryCode)) {
      assignments[row.slot_id] = {
        brand: row.active_brand,
        scope: countryCode,
        adHeadline: row.ad_headline || "",
        adDescription: row.ad_description || row.featured_products || "",
        ctaUrl: row.cta_url || "",
        brandLogoUrl: row.brand_logo_url || "",
        productImageUrl: row.product_image_url || "",
        expiresAt: row.expires_at || null,
        contractTermYears: row.contract_term_years || 1,
        lockedByExclusive: false,
      };
    }
    // Priority 1: Continental Exclusive overrides all 54 countries
    for (const row of validRows.filter((r) => r.country_code === "CONTINENTAL_EXCLUSIVE")) {
      assignments[row.slot_id] = {
        brand: row.active_brand,
        scope: "CONTINENTAL_EXCLUSIVE",
        adHeadline: row.ad_headline || "",
        adDescription: row.ad_description || row.featured_products || "",
        ctaUrl: row.cta_url || "",
        brandLogoUrl: row.brand_logo_url || "",
        productImageUrl: row.product_image_url || "",
        expiresAt: row.expires_at || null,
        contractTermYears: row.contract_term_years || 1,
        lockedByExclusive: true,
      };
    }
  }

  const resolvedSlots = DEFAULT_SPONSOR_SLOTS.map((slot) => {
    const active = assignments[slot.id];
    const pricing = getLocalizedSlotPrice(slot.id, countryCode);
    const isSponsored = Boolean(active);
    return {
      ...slot,
      activeBrand: active ? active.brand : slot.defaultBrand,
      adHeadline: active?.adHeadline || "",
      adDescription: active?.adDescription || slot.inGameMechanic,
      ctaUrl: active?.ctaUrl || "",
      brandLogoUrl: active?.brandLogoUrl || "",
      productImageUrl: active?.productImageUrl || "",
      expiresAt: active?.expiresAt || null,
      contractTermYears: active?.contractTermYears || 1,
      isSponsored,
      lockedByExclusive: Boolean(active?.lockedByExclusive),
      sponsorScope: active ? active.scope : "DEFAULT",
      openForBidding: !active?.lockedByExclusive,
      pricing,
    };
  });

  return NextResponse.json(
    { detectedCountry: vercelGeo || "KE", activeCountry: countryCode, slots: resolvedSlots },
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } }
  );
}
