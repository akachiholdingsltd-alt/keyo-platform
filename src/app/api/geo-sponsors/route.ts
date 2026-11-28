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
  const assignments: Record<string, { brand: string; scope: string; products: string; lockedByExclusive: boolean }> = {};

  if (supabase) {
    const { data } = await supabase
      .from("geo_sponsor_assignments")
      .select("slot_id, country_code, active_brand, featured_products")
      .in("country_code", [countryCode, "PAN_AFRICA", "CONTINENTAL_EXCLUSIVE"]);

    if (data) {
      // Priority 3: Pan-African Standard fallback
      for (const row of data.filter((r) => r.country_code === "PAN_AFRICA")) {
        assignments[row.slot_id] = {
          brand: row.active_brand,
          scope: "PAN_AFRICA",
          products: row.featured_products || "",
          lockedByExclusive: false,
        };
      }
      // Priority 2: National country winner
      for (const row of data.filter((r) => r.country_code === countryCode)) {
        assignments[row.slot_id] = {
          brand: row.active_brand,
          scope: countryCode,
          products: row.featured_products || "",
          lockedByExclusive: false,
        };
      }
      // Priority 1: Continental Exclusive overrides everything across all 54 countries
      for (const row of data.filter((r) => r.country_code === "CONTINENTAL_EXCLUSIVE")) {
        assignments[row.slot_id] = {
          brand: row.active_brand,
          scope: "CONTINENTAL_EXCLUSIVE",
          products: row.featured_products || "",
          lockedByExclusive: true,
        };
      }
    }
  }

  const resolvedSlots = DEFAULT_SPONSOR_SLOTS.map((slot) => {
    const active = assignments[slot.id];
    const pricing = getLocalizedSlotPrice(slot.id, countryCode);
    const isSponsored = Boolean(active);
    return {
      ...slot,
      activeBrand: active ? active.brand : slot.defaultBrand,
      isSponsored,
      lockedByExclusive: Boolean(active?.lockedByExclusive),
      sponsorScope: active ? active.scope : "DEFAULT",
      openForBidding: !active?.lockedByExclusive,
      biddingInvite: active?.lockedByExclusive
        ? `Exclusive Continental Partner: ${active.brand}`
        : isSponsored
        ? `Active in ${pricing.countryName}: ${active.brand} (Open to Outbid)`
        : `${slot.defaultBrand} — Open for Bidding in ${pricing.countryName}`,
      pricing,
    };
  });

  return NextResponse.json(
    {
      detectedCountry: vercelGeo || "KE",
      activeCountry: countryCode,
      slots: resolvedSlots,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    }
  );
}
