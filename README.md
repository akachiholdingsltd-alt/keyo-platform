# KEYO — Full-Stack Agribusiness Wealth Platform & Multiplayer Game

Deployable **Next.js 15 (App Router, TypeScript, Tailwind CSS) + Supabase (Auth, Postgres, Realtime)** codebase for **KEYO**, an agribusiness financial literacy platform and multiplayer value-chain board game built in Kenya for Africa and a global audience.

## Key Features
- **Passwordless Magic-Link Auth** (`/login` + `/auth/callback`) via Supabase Auth.
- **Real-Time Multiplayer Game Lobbies** (`/lobby` & `/play/[roomCode]`) supporting 2–6 players via Supabase Realtime, plus instant Solo Practice mode.
- **20 Agricultural Value-Chain Professions & 6 Outer-Track Dreams** (`src/lib/game/data.ts`) covering production, aggregation, cold-chain logistics, agronomy, farm architecture, agri-law, agri-insurance, and agrovets.
- **White-Label Banking Slot (`Keyo Bank`) & Live Partner Bidding Portal** (`/partners` + `/api/bids`) so banks, insurers, agrovets, and logistics firms can bid to brand slots and embed their real products into gameplay.
- **Agri-Finance Calculators** (`/tools`) with KES/USD toggle (Keyo Bank Agri-Loan & Mechanization Calculator, Farm Cash Flow Evaluator, Personal Financial Statement).
- **Community Impact Dashboard** (`/impact`) tracking the 10% revenue share allocated to Rural & Smallholder Livelihoods.

## 5-Minute Deployment Guide (Supabase + Vercel)
1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Run the Database Migration**: Open the Supabase SQL Editor and run `supabase/migrations/001_initial_schema.sql`.
3. **Configure Auth**: In Supabase Authentication -> URL Configuration, add `http://localhost:3000/auth/callback` and your production Vercel URL `https://your-domain.vercel.app/auth/callback`.
4. **Run Locally**:
   ```bash
   cp .env.example .env.local
   # Paste your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
   npm install
   npm run dev
   ```
5. **Deploy Live on Vercel**: Push this folder to GitHub, import into [vercel.com](https://vercel.com), add the 3 environment variables from `.env.example`, and click **Deploy**.
