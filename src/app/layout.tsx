import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KEYO — Harvest Your Freedom | Agribusiness Wealth Platform & Game",
  description:
    "Financial education platform and multiplayer agribusiness value-chain board game built in Kenya for Africa and the world.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen flex flex-col antialiased`}>
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="bg-emerald-950 text-emerald-200/80 border-t border-emerald-900 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div>
              <strong className="text-white text-sm">KEYO</strong> — Agribusiness Wealth Education &amp; Value-Chain Board Game. Built in Kenya for Africa &amp; the World.
            </div>
            <div>10% of platform &amp; sponsor revenue funds Rural &amp; Smallholder Livelihoods.</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
