-- KEYO v5 Migration: Geo-Fenced Country Sponsor Assignments & Standardized Multi-Currency Bids
-- Safe to run multiple times in Supabase SQL Editor.

create table if not exists public.geo_sponsor_assignments (
  slot_id text not null references public.sponsor_slots(id) on delete cascade,
  country_code text not null default 'PAN_AFRICA',
  active_brand text not null,
  featured_products text not null default '',
  billing_cycle text not null default 'annual' check (billing_cycle in ('monthly', 'annual')),
  updated_at timestamptz not null default now(),
  primary key (slot_id, country_code)
);

alter table public.sponsor_bids
  add column if not exists currency_code text not null default 'USD',
  add column if not exists billing_cycle text not null default 'annual';

alter table public.geo_sponsor_assignments enable row level security;

drop policy if exists "Public read geo sponsors" on public.geo_sponsor_assignments;
create policy "Public read geo sponsors" on public.geo_sponsor_assignments for select using (true);

drop policy if exists "Admin manage geo sponsors" on public.geo_sponsor_assignments;
create policy "Admin manage geo sponsors" on public.geo_sponsor_assignments for all using (true) with check (true);
