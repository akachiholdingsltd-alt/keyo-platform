import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isValidAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN || "KEYO2026";
  return Boolean(pin && pin === expected);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { pin, action, bidId, slotId, activeBrand, floorBidKes } = body ?? {};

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

    await supabase
      .from("sponsor_bids")
      .update({ status: "outbid" })
      .eq("slot_id", bid.slot_id)
      .neq("id", bid.id);

    await supabase
      .from("sponsor_bids")
      .update({ status: "accepted" })
      .eq("id", bid.id);

    const { error: slotErr } = await supabase
      .from("sponsor_slots")
      .update({
        status: "active_sponsor",
        active_brand: bid.company_name,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bid.slot_id);

    if (slotErr) {
      return NextResponse.json({ error: slotErr.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, activatedBrand: bid.company_name, slotId: bid.slot_id });
  }

  if (action === "reset_slot" && slotId) {
    const { error } = await supabase
      .from("sponsor_slots")
      .update({
        status: "open_for_bidding",
        active_brand: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", slotId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, slotId });
  }

  if (action === "override_slot" && slotId) {
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof activeBrand === "string") {
      updateData.active_brand = activeBrand.trim() || null;
      updateData.status = activeBrand.trim() ? "active_sponsor" : "open_for_bidding";
    }
    if (Number(floorBidKes) > 0) {
      updateData.floor_bid_kes = Number(floorBidKes);
    }

    const { error } = await supabase
      .from("sponsor_slots")
      .update(updateData)
      .eq("id", slotId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, slotId });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
