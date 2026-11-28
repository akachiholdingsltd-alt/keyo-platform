import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEFAULT_SPONSOR_SLOTS } from "@/lib/game/data";

const bidRateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = bidRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    bidRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ slots: DEFAULT_SPONSOR_SLOTS, bids: [], mode: "demo" });
  }
  const [{ data: slots }, { data: bids }] = await Promise.all([
    supabase.from("sponsor_slots").select("*").order("floor_bid_kes", { ascending: false }),
    supabase
      .from("sponsor_bids")
      .select("id, slot_id, country_code, company_name, proposed_products, bid_amount_kes, status, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  return NextResponse.json({ slots: slots ?? DEFAULT_SPONSOR_SLOTS, bids: bids ?? [], mode: "live" });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Too many bid submissions. Please wait 10 minutes." }, { status: 429 });
  }

  const body = await request.json();
  const { slotId, countryCode = "PAN_AFRICA", companyName, contactEmail, proposedProducts, bidAmountKes } = body ?? {};
  if (!slotId || !companyName || !contactEmail || !proposedProducts || !Number(bidAmountKes)) {
    return NextResponse.json({ error: "All bid fields are required." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      bid: {
        id: `demo_${Date.now()}`,
        slot_id: slotId,
        country_code: countryCode,
        company_name: companyName,
        proposed_products: proposedProducts,
        bid_amount_kes: Number(bidAmountKes),
        status: "pending",
        created_at: new Date().toISOString(),
      },
      mode: "demo",
      message: "Bid recorded in demo mode.",
    });
  }

  const { data, error } = await supabase
    .from("sponsor_bids")
    .insert({
      slot_id: slotId,
      country_code: countryCode,
      company_name: companyName,
      contact_email: contactEmail,
      proposed_products: proposedProducts,
      bid_amount_kes: Number(bidAmountKes),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ bid: data, mode: "live" }, { status: 201 });
}
