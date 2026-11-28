import Link from "next/link";
import { notFound } from "next/navigation";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

export const revalidate = 60;

export default async function CustomCmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = createPublicSupabaseClient();
  if (!supabase) return notFound();

  const { data: page } = await supabase
    .from("cms_pages")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (!page) return notFound();

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-[#052017] text-white rounded-3xl overflow-hidden border-2 border-[#d4a23a]/40 shadow-xl">
        {page.hero_image_url && (
          <img src={page.hero_image_url} alt={page.title} className="w-full max-h-80 object-cover" />
        )}
        <div className="p-8 space-y-3">
          <Link href="/" className="text-xs font-bold uppercase tracking-widest text-[#f3d27a] hover:underline">
            &larr; Back to KEYO
          </Link>
          <h1 className="text-3xl sm:text-4xl font-black">{page.title}</h1>
          {page.subtitle && <p className="text-emerald-100/90 text-base">{page.subtitle}</p>}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-4 text-slate-800 leading-relaxed whitespace-pre-line text-sm sm:text-base">
        {page.body_text}
      </div>
    </article>
  );
}
