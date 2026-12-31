-- E Labs recruitment: database schema
-- Run once against your Postgres database (Neon / Supabase / local):
--   psql "$DATABASE_URL" -f db/schema.sql
-- Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists applications (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique,
  full_name       text not null,
  roll_number     text not null,
  roll_number_key text not null,          -- normalised (upper-case, no spaces) for duplicate checks
  email           text not null,
  email_key       text not null,          -- normalised (lower-case) for duplicate checks
  phone           text not null,
  year_of_study   text not null,
  branch          text not null,
  house           text not null check (house in ('ravenclaw', 'hufflepuff', 'gryffindor', 'slytherin')),
  subdomains      text[] not null,
  skills          text not null,
  experience      text,
  projects        text,
  portfolio_url   text,
  interests       text,
  why_join        text not null,
  learn           text not null,
  contribute      text not null,
  consent_at      timestamptz not null,
  status          text not null default 'submitted',
  created_at      timestamptz not null default now(),
  constraint applications_email_key_unique unique (email_key),
  constraint applications_roll_key_unique unique (roll_number_key)
);

create index if not exists applications_house_idx on applications (house);
create index if not exists applications_created_idx on applications (created_at desc);

-- Supabase: keep the table private. The API route connects with a server-side
-- connection string, so no public (anon) access is needed.
alter table applications enable row level security;
