-- KEYO v7 Migration: Per-Client Ad Manager & 1-Year / 3-Year Contract Durations
-- Safe to run multiple times in Supabase SQL Editor.

alter table public.geo_sponsor_assignments
  add column if not exists ad_headline text not null default '',
  add column if not exists ad_description text not null default '',
  add column if not exists cta_url text not null default '',
  add column if not exists home_country_code text not null default 'KE',
  add column if not exists contract_term_years int not null default 1 check (contract_term_years in (1, 3)),
  add column if not exists starts_at timestamptz not null default now(),
  add column if not exists expires_at timestamptz not null default (now() + interval '1 year'),
  add column if not exists is_active boolean not null default true;

alter table public.sponsor_bids
  add column if not exists contract_term_years int not null default 1 check (contract_term_years in (1, 3)),
  add column if not exists home_country_code text not null default 'KE';
