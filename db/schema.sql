-- D-Journal schema: plain PostgreSQL + Better Auth tables. Safe to re-run.
-- Access control is enforced in the app (every query filters by user_id).

create extension if not exists pgcrypto;

-- ───────────── Better Auth core tables ─────────────
create table if not exists "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  username text unique
);
-- Existing databases: add the login username column (users are seeded with scripts/seed-users.mjs).
alter table "user" add column if not exists username text unique;

create table if not exists "session" (
  id text primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user"(id) on delete cascade
);
create index if not exists session_user_idx on "session" ("userId");

create table if not exists "account" (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists account_user_idx on "account" ("userId");

create table if not exists "verification" (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index if not exists verification_identifier_idx on "verification" (identifier);

-- ───────────── App tables ─────────────
-- ───────────── accounts ─────────────
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  balance numeric not null default 0,
  color text not null default '#7C6CF2',
  consistency_rule numeric not null default 0,
  profit_target numeric not null default 0,
  max_daily_loss numeric not null default 0,
  max_drawdown numeric not null default 0,
  drawdown_type text not null default 'eod' check (drawdown_type in ('eod','intraday')),
  stage text not null default 'eval' check (stage in ('eval','funded','live')),
  market text not null default 'futures' check (market in ('futures','cfd')),
  status text not null default 'active' check (status in ('active','passed','failed')),
  locked boolean not null default false,
  locked_at timestamptz,
  result_note text,
  created_at timestamptz not null default now()
);
-- Existing databases: allow stage 'live' (broker live account).
alter table public.accounts drop constraint if exists accounts_stage_check;
alter table public.accounts add constraint accounts_stage_check check (stage in ('eval','funded','live'));
-- Existing databases: market the account trades (futures contracts or CFD lots).
alter table public.accounts add column if not exists market text not null default 'futures' check (market in ('futures','cfd'));

-- ───────────── trades ─────────────
create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  date date not null,
  instrument text not null,
  instrument_label text,
  session text,
  session_time text,
  entry_time text,
  exit_time text,
  direction text not null check (direction in ('Long','Short')),
  contracts numeric not null default 1,
  entry_price numeric not null,
  exit_price numeric not null,
  risk_usd numeric,
  risk_pts numeric,
  reward_usd numeric,
  reward_pts numeric,
  rr_achieved numeric,
  pnl numeric not null default 0,
  intraday_low numeric,
  setup text,
  a_plus_setup text check (a_plus_setup in ('Yes','No')),
  trend_direction text check (trend_direction in ('Uptrend','Downtrend','Range')),
  htf_bias text check (htf_bias in ('Bullish','Bearish','Neutral')),
  entry_confirmation text check (entry_confirmation in ('Valid','Invalid')),
  news_nearby text check (news_nearby in ('Yes','No')),
  grade text check (grade in ('A','B','C','D','F')),
  confidence_before numeric,
  emotions_before text,
  emotions_after text,
  followed_plan text check (followed_plan in ('Yes','No')),
  revenge_trade text check (revenge_trade in ('Yes','No')),
  fomo text check (fomo in ('Yes','No')),
  notes text,
  entry_screenshot_url text,
  exit_screenshot_url text,
  created_at timestamptz not null default now()
);
create index if not exists trades_user_account_date_idx on public.trades (user_id, account_id, date desc);
create index if not exists trades_account_idx on public.trades (account_id);

-- ───────────── setups ─────────────
create table if not exists public.setups (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  name text not null,
  description text,
  criteria text,
  color text not null default '#7C6CF2',
  created_at timestamptz not null default now()
);
create index if not exists setups_user_idx on public.setups (user_id);

-- ───────────── daily_reviews ─────────────
create table if not exists public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  date date not null,
  best_trade_label text,
  best_trade_pnl numeric,
  worst_mistake_label text,
  worst_mistake_pnl numeric,
  what_to_repeat text,
  one_thing_to_improve text,
  tomorrows_focus text,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

-- ───────────── reports ─────────────
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  from_date date not null,
  to_date date not null,
  title text,
  what_went_well text,
  what_to_improve text,
  focus_next text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, account_id, from_date, to_date)
);

-- ───────────── goals ─────────────
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category text not null check (category in ('performance','process')),
  metric text not null,
  title text not null,
  target_value numeric not null,
  direction text not null check (direction in ('at_least','at_most')),
  period text not null check (period in ('week','month','quarter','all','custom')),
  from_date date,
  to_date date,
  created_at timestamptz not null default now()
);
create index if not exists goals_account_idx on public.goals (account_id);

-- ───────────── notes ─────────────
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  trade_id uuid references public.trades(id) on delete set null,
  title text not null,
  body text not null default '',
  resolution text not null default '',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_account_idx on public.notes (account_id, pinned desc, updated_at desc);

-- ───────────── trade_screenshots ─────────────
create table if not exists public.trade_screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  trade_id uuid not null references public.trades(id) on delete cascade,
  url text not null,
  label text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists trade_screenshots_trade_idx on public.trade_screenshots (trade_id, position);

-- ───────────── daily_analyses ─────────────
create table if not exists public.daily_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  date date not null,
  htf_bias text,
  key_levels text,
  news_events text,
  plan text,
  market_update text,
  emotional_state text,
  deviations text,
  what_happened text,
  lessons text,
  what_to_repeat text,
  what_to_improve text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, account_id, date)
);

-- ───────────── daily_analysis_screenshots ─────────────
create table if not exists public.daily_analysis_screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references "user"(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  date date not null,
  phase text not null check (phase in ('pre','mid','end')),
  url text not null,
  label text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists das_account_date_idx on public.daily_analysis_screenshots (account_id, date, phase, position);

-- ───────────── updated_at trigger ─────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists reports_updated_at on public.reports;
create trigger reports_updated_at before update on public.reports
  for each row execute function public.set_updated_at();
drop trigger if exists notes_updated_at on public.notes;
create trigger notes_updated_at before update on public.notes
  for each row execute function public.set_updated_at();
drop trigger if exists daily_analyses_updated_at on public.daily_analyses;
create trigger daily_analyses_updated_at before update on public.daily_analyses
  for each row execute function public.set_updated_at();

