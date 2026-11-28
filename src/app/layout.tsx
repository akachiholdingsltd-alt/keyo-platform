import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ActivityTracker from "@/components/ActivityTracker";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { DEFAULT_PLATFORM_SETTINGS, type PlatformSettings } from "@/lib/game/data";

export const revalidate = 300;

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KEYO — The Agribusiness Wealth Game",
  description:
    "African-themed agribusiness financial education platform and real-time multiplayer value-chain board game built in Kenya for Africa and the world.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings: PlatformSettings = DEFAULT_PLATFORM_SETTINGS;
  let customPages: { slug: string; title: string }[] = [];
  const supabase = createPublicSupabaseClient();
  if (supabase) {
    const { data } = await supabase
      .from("platform_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();
    if (data) settings = { ...DEFAULT_PLATFORM_SETTINGS, ...data };
    const { data: pagesData } = await supabase.from("cms_pages").select("slug, title").eq("is_published", true).eq("show_in_nav", true);
    if (pagesData) customPages = pagesData;
  }

  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen flex flex-col antialiased`}>
        <ActivityTracker />
        <Navbar initialSettings={settings} customPages={customPages} />
        <main className="flex-1">{children}</main>
        <div className="african-ribbon mt-12" />
        <footer className="bg-[#052017] text-emerald-100/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <img src="/keyo-logo.webp" alt="KEYO" className="w-10 h-10 rounded-lg border border-[#d4a23a]/40 object-cover" />
              <div>
                <strong className="text-[#f3d27a] text-sm tracking-wider">{settings.site_title} — THE AGRIBUSINESS WEALTH GAME</strong>
                <div className="text-emerald-200/70">Built in Kenya for Africa &amp; the World.</div>
              </div>
            </div>
            <div className="text-amber-200/90 font-medium">
              {settings.community_impact_pct}% of revenue funds {settings.community_fund_name}.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
