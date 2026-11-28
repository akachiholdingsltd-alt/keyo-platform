-- KEYO v4 Migration: 54-Country Sponsor Bidding Support
-- Safe to run multiple times in Supabase SQL Editor.

alter table public.sponsor_slots
  add column if not exists country_code text not null default 'PAN_AFRICA';

alter table public.sponsor_bids
  add column if not exists country_code text not null default 'PAN_AFRICA';

alter table public.room_players
  add column if not exists country_code text not null default 'KE';
