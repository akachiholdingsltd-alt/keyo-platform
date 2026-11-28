-- KEYO v2 Upgrade Migration: Platform CMS Settings, Admin Controls & Multiplayer Chat
-- Safe to run multiple times in Supabase SQL Editor.

-- 1. Live Editable Platform Settings (CMS + Community Impact %)
create table if not exists public.platform_settings (
  id text primary key default 'default',
  site_title text not null default 'KEYO',
  announcement_text text not null default 'KEYO — Built in Kenya for Africa & the Global Agribusiness Value Chain.',
  hero_badge text not null default 'Harvest Your Freedom • Kenya • Africa • World',
  hero_headline text not null default 'Master the Agribusiness Value Chain. Escape the Subsistence Trap.',
  hero_subtext text not null default 'KEYO is a full-stack financial literacy platform and real-time multiplayer investing game built for every role along the agricultural value chain.',
  community_fund_name text not null default 'KEYO Community Livelihoods Fund',
  community_impact_pct numeric(5,2) not null default 10.00 check (community_impact_pct between 0 and 100),
  usd_exchange_rate numeric(8,2) not null default 129.00,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values ('default') on conflict (id) do nothing;

-- 2. Real-Time In-Room Multiplayer Chat
create table if not exists public.room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.game_rooms(id) on delete cascade,
  sender_name text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Enable RLS
alter table public.platform_settings enable row level security;
alter table public.room_messages enable row level security;

-- Idempotent Policies
drop policy if exists "Public read platform settings" on public.platform_settings;
create policy "Public read platform settings" on public.platform_settings for select using (true);

drop policy if exists "Admin update platform settings" on public.platform_settings;
create policy "Admin update platform settings" on public.platform_settings for update using (true);

drop policy if exists "Public read room messages" on public.room_messages;
create policy "Public read room messages" on public.room_messages for select using (true);

drop policy if exists "Anyone insert room messages" on public.room_messages;
create policy "Anyone insert room messages" on public.room_messages for insert with check (true);

-- Allow admin slot & bid updates cleanly
drop policy if exists "Allow sponsor slot updates" on public.sponsor_slots;
create policy "Allow sponsor slot updates" on public.sponsor_slots for update using (true);

drop policy if exists "Allow sponsor bid updates" on public.sponsor_bids;
create policy "Allow sponsor bid updates" on public.sponsor_bids for update using (true);

-- Allow room_players updates for turn progression
drop policy if exists "Allow room player join" on public.room_players;
create policy "Allow room player join" on public.room_players for insert with check (true);

drop policy if exists "Allow room player updates" on public.room_players;
create policy "Allow room player updates" on public.room_players for update using (true);

drop policy if exists "Allow game room creation" on public.game_rooms;
create policy "Allow game room creation" on public.game_rooms for insert with check (true);

drop policy if exists "Allow game room updates" on public.game_rooms;
create policy "Allow game room updates" on public.game_rooms for update using (true);

-- Add room_messages to Realtime safely
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'room_messages'
  ) then
    alter publication supabase_realtime add table public.room_messages;
  end if;
end $$;
