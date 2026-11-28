# KEYO v2 — Full-Stack Agribusiness Wealth Platform & Multiplayer Game

Deployable **Next.js 15 + Supabase** codebase for **KEYO**.

## What's New in v2
- **Real-Time 2–6 Player Turns & In-Room Chat** (`/lobby`, `/play/[roomCode]`): Share a 6-character room code or invite link so friends and agribusiness clubs can play turn-by-turn across devices with live chat.
- **Admin & Sponsor Approval Dashboard (`/admin`)**:
  - Edit site copy, hero headline, announcement banner, USD rate, and **Community Impact %** live in Postgres.
  - Review incoming corporate bids and click **Approve & Activate Brand** to swap **Keyo Bank** (or any value-chain slot) across every live game board in one click.
  - Default Admin PIN: `KEYO2026` (change it anytime by adding `ADMIN_PIN` in Vercel Environment Variables).
- **90-Card Agribusiness Deck** (`src/lib/game/data.ts`): 28 Small Deals, 22 Big Deals, 18 Market/Climate Shocks, 12 Doodads, and 10 Fast Track Mega Deals.

## Upgrading Your Live Deployment
1. Run `supabase/migrations/002_v2_upgrades.sql` in your **Supabase SQL Editor**.
2. Upload the updated `src` and `supabase` folders to your GitHub repo (`keyo-platform`) and click **Commit changes**. Vercel will automatically redeploy.
3. *(Optional)* In Vercel → **Settings → Environment Variables**, add `ADMIN_PIN` (Type: Secret) with your private admin password.

## Connecting Your Custom Domain (e.g. `keyo.co.ke` or `playkeyo.com`)
1. Purchase your domain from any registrar (e.g. Kenya Web Experts, Safaricom Domains, Namecheap, or Cloudflare).
2. In **Vercel → `keyo-platform` → Settings → Domains**, type your domain and click **Add**.
3. Copy the DNS records Vercel shows (`A` record `76.76.21.21` and `CNAME` `cname.vercel-dns.com`) into your domain registrar's DNS panel.
4. Once SSL turns green in Vercel, add `https://yourdomain.com/auth/callback` in **Supabase → Authentication → URL Configuration → Redirect URLs**.
