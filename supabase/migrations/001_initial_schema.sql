-- KEYO Agribusiness Wealth Platform — Initial Postgres Schema & RLS
-- Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null,
  country text default 'Kenya',
  preferred_currency text not null default 'KES' check (preferred_currency in ('KES', 'USD')),
  games_played int not null default 0,
  games_won int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. White-Label Sponsor Slots (Keyo Bank + Value-Chain Slots)
create table if not exists public.sponsor_slots (
  id text primary key,
  slot_name text not null,
  status text not null default 'open_for_bidding' check (status in ('open_for_bidding', 'active_sponsor')),
  default_brand text not null,
  active_brand text,
  featured_products jsonb not null default '[]'::jsonb,
  in_game_mechanic text not null,
  floor_bid_kes bigint not null default 1000000,
  updated_at timestamptz not null default now()
);

-- 3. Corporate Sponsor Bids
create table if not exists public.sponsor_bids (
  id uuid primary key default gen_random_uuid(),
  slot_id text not null references public.sponsor_slots(id) on delete cascade,
  company_name text not null,
  contact_email text not null,
  proposed_products text not null,
  bid_amount_kes bigint not null check (bid_amount_kes > 0),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'outbid', 'withdrawn')),
  created_at timestamptz not null default now()
);

-- 4. Multiplayer Game Rooms
create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  host_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
  max_players int not null default 6 check (max_players between 1 and 6),
  current_turn_index int not null default 0,
  turn_number int not null default 1,
  active_bank_brand text not null default 'Keyo Bank',
  sponsor_overrides jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Players inside a Game Room
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  seat_index int not null,
  profession_id text not null,
  dream_id text not null,
  track text not null default 'inner' check (track in ('inner', 'outer')),
  board_position int not null default 0,
  cash bigint not null default 0,
  salary bigint not null default 0,
  taxes bigint not null default 0,
  base_expenses bigint not null default 0,
  children int not null default 0,
  child_cost bigint not null default 10000,
  insured boolean not null default false,
  legal_retainer boolean not null default false,
  charity_turns int not null default 0,
  assets jsonb not null default '[]'::jsonb,
  liabilities jsonb not null default '[]'::jsonb,
  ft_base_income bigint not null default 0,
  ft_added_income bigint not null default 0,
  is_winner boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (room_id, seat_index)
);

-- 6. Immutable Game Event Log
create table if not exists public.game_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  player_id uuid references public.room_players(id) on delete set null,
  turn_number int not null,
  event_type text not null,
  summary text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. Community Impact Ledger (10% Revenue Share)
create table if not exists public.community_impact_ledger (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  gross_revenue_kes bigint not null,
  allocation_pct numeric(5,2) not null default 10.00,
  allocated_kes bigint generated always as (round(gross_revenue_kes * allocation_pct / 100.0)) stored,
  program_area text not null,
  recorded_at timestamptz not null default now()
);

-- Seed Default White-Label Value-Chain Sponsor Slots
insert into public.sponsor_slots (id, slot_name, status, default_brand, featured_products, in_game_mechanic, floor_bid_kes)
values
  ('bank', 'Banking & Agri-Finance (Keyo Bank)', 'open_for_bidding', 'Keyo Bank', '["Dairy Loan","Smallholder Crop Loan","Horticulture & Floriculture Loan","Agri Mechanization (50% Dep = 0% Int)","LPO Financing (60%)"]'::jsonb, 'Replaces Keyo Bank on the board center, Bank Desk, and Deal Card co-financing with the winning bank brand and products.', 2500000),
  ('insurance', 'Agricultural Insurance', 'open_for_bidding', 'Keyo Shield Insurance', '["Index-Based Drought Cover","Livestock Mortality Cover","Greenhouse Storm Cover"]'::jsonb, 'Players activate your monthly policy to reduce Climate & Crop Failure shock penalties by 75%.', 1200000),
  ('agrovet', 'Agrovet & Certified Inputs', 'open_for_bidding', 'Keyo Certified Inputs', '["Drought-Tolerant Seeds","Bio-Fertilizers","Poultry & Dairy Feeds"]'::jsonb, 'Boosts monthly cash flow yields on farm production opportunity cards.', 1000000),
  ('coldchain', 'Cold-Chain & Logistics', 'open_for_bidding', 'Keyo Cold-Chain', '["Solar Cold Rooms","Refrigerated Produce Trucks","Packhouse Grading"]'::jsonb, 'Eliminates post-harvest spoilage penalties on Market & Transport events.', 1200000),
  ('legal', 'Agri-Legal & Land Registry', 'open_for_bidding', 'Keyo Agri-Legal', '["Land Title Due Diligence","Export Offtake Contracts","Cooperative Governance"]'::jsonb, 'Protects players from Land Title Disputes and Fast Track Export Compliance Audits.', 900000),
  ('marketing', 'Export & Agri-Marketing', 'open_for_bidding', 'Keyo Export Desk', '["AfCFTA Buyer Marketplace","EU/Middle East Offtake","Traceability Branding"]'::jsonb, 'Unlocks premium resale multipliers on Market Surge cards.', 1000000)
on conflict (id) do nothing;

-- Enable Row-Level Security
alter table public.profiles enable row level security;
alter table public.sponsor_slots enable row level security;
alter table public.sponsor_bids enable row level security;
alter table public.game_rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.game_events enable row level security;
alter table public.community_impact_ledger enable row level security;

-- Public Read Policies
create policy "Public read sponsor slots" on public.sponsor_slots for select using (true);
create policy "Public read impact ledger" on public.community_impact_ledger for select using (true);
create policy "Anyone can submit sponsor bid" on public.sponsor_bids for insert with check (true);
create policy "Public read sponsor bid summaries" on public.sponsor_bids for select using (true);

-- Authenticated Policies for Profiles & Multiplayer Rooms
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Authenticated read game rooms" on public.game_rooms for select using (true);
create policy "Authenticated create game rooms" on public.game_rooms for insert with check (auth.uid() is not null);
create policy "Authenticated update game rooms" on public.game_rooms for update using (auth.uid() is not null);

create policy "Authenticated read room players" on public.room_players for select using (true);
create policy "Authenticated join room" on public.room_players for insert with check (auth.uid() is not null);
create policy "Players update own seat" on public.room_players for update using (auth.uid() = user_id);

create policy "Authenticated read game events" on public.game_events for select using (true);
create policy "Authenticated insert game events" on public.game_events for insert with check (auth.uid() is not null);

-- Enable Supabase Realtime for Multiplayer Tables
alter publication supabase_realtime add table public.game_rooms;
alter publication supabase_realtime add table public.room_players;
alter publication supabase_realtime add table public.game_events;
