import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isValidAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN || "KEYO2026";
  return Boolean(pin && pin === expected);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { pin, action, bidId, slotId, countryCode = "PAN_AFRICA", activeBrand } = body ?? {};

  if (!isValidAdminPin(pin)) {
    return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "demo" });
  }

  if (action === "approve_bid" && bidId) {
    const { data: bid, error: bidErr } = await supabase
      .from("sponsor_bids")
      .select("*")
      .eq("id", bidId)
      .single();

    if (bidErr || !bid) {
      return NextResponse.json({ error: "Bid not found." }, { status: 404 });
    }

    const targetCountry = bid.country_code || "PAN_AFRICA";

    await supabase
      .from("sponsor_bids")
      .update({ status: "outbid" })
      .eq("slot_id", bid.slot_id)
      .eq("country_code", targetCountry)
      .neq("id", bid.id);

    await supabase
      .from("sponsor_bids")
      .update({ status: "accepted" })
      .eq("id", bid.id);

    const { error: geoErr } = await supabase
      .from("geo_sponsor_assignments")
      .upsert({
        slot_id: bid.slot_id,
        country_code: targetCountry,
        active_brand: bid.company_name,
        featured_products: bid.proposed_products || "",
        billing_cycle: bid.billing_cycle || "annual",
        updated_at: new Date().toISOString(),
      });

    if (geoErr) {
      return NextResponse.json({ error: geoErr.message }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      activatedBrand: bid.company_name,
      slotId: bid.slot_id,
      countryCode: targetCountry,
    });
  }

  if (action === "reset_slot" && slotId) {
    const { error } = await supabase
      .from("geo_sponsor_assignments")
      .delete()
      .eq("slot_id", slotId)
      .eq("country_code", countryCode);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, slotId, countryCode });
  }

  if (action === "override_slot" && slotId && activeBrand) {
    const { error } = await supabase
      .from("geo_sponsor_assignments")
      .upsert({
        slot_id: slotId,
        country_code: countryCode,
        active_brand: String(activeBrand).trim(),
        updated_at: new Date().toISOString(),
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, slotId, countryCode });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
