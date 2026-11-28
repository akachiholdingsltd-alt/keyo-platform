import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isValidAdminPin(pin: string | null | undefined): boolean {
  const expected = process.env.ADMIN_PIN || "KEYO2026";
  return Boolean(pin && pin === expected);
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ pages: [] });
  const { data } = await supabase
    .from("cms_pages")
    .select("*")
    .order("updated_at", { ascending: false });
  return NextResponse.json({ pages: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { pin, action = "upsert", slug, title, subtitle = "", heroImageUrl = "", bodyText = "", showInNav = true, isPublished = true } = body ?? {};
  if (!isValidAdminPin(pin)) {
    return NextResponse.json({ error: "Invalid Admin PIN." }, { status: 401 });
  }
  const cleanSlug = String(slug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!cleanSlug) return NextResponse.json({ error: "Valid page slug is required (e.g. about-us)." }, { status: 400 });

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ ok: true, mode: "demo" });

  if (action === "delete") {
    const { error } = await supabase.from("cms_pages").delete().eq("slug", cleanSlug);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, deleted: cleanSlug });
  }

  if (!title || !String(title).trim()) {
    return NextResponse.json({ error: "Page title is required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("cms_pages")
    .upsert({
      slug: cleanSlug,
      title: String(title).trim(),
      subtitle: String(subtitle).trim(),
      hero_image_url: String(heroImageUrl).trim(),
      body_text: String(bodyText),
      show_in_nav: Boolean(showInNav),
      is_published: Boolean(isPublished),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, page: data });
}
