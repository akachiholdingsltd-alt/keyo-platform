-- KEYO v9 Migration: Player Behavioral Analytics & Per-Client Sponsor Feedback Inbox
-- Safe to run multiple times in Supabase SQL Editor.

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  country_code text not null default 'KE',
  region text not null default 'East',
  profession_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.client_feedback (
  id uuid primary key default gen_random_uuid(),
  slot_id text not null,
  country_code text not null default 'KE',
  client_brand text not null,
  player_name text not null default 'Anonymous Player',
  player_country text not null default 'KE',
  comment text not null,
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;
alter table public.client_feedback enable row level security;

drop policy if exists "Anyone insert analytics" on public.analytics_events;
create policy "Anyone insert analytics" on public.analytics_events for insert with check (true);

drop policy if exists "Read analytics for reports" on public.analytics_events;
create policy "Read analytics for reports" on public.analytics_events for select using (true);

drop policy if exists "Anyone submit client feedback" on public.client_feedback;
create policy "Anyone submit client feedback" on public.client_feedback for insert with check (true);

drop policy if exists "Read client feedback" on public.client_feedback;
create policy "Read client feedback" on public.client_feedback for select using (true);
