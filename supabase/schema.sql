-- ============================================================
-- Innovation Savings Association — Supabase SQL Schema
-- Run this in your Supabase SQL editor (Dashboard > SQL Editor)
-- ============================================================

-- 1. MEMBERS
create table if not exists public.members (
  id            uuid primary key default gen_random_uuid(),
  first_name    text not null,
  last_name     text not null,
  phone_number  text,
  email         text,
  join_date     date not null default current_date,
  active        boolean not null default true,
  created_at    timestamptz default now()
);

-- 2. CONTRIBUTIONS
create table if not exists public.contributions (
  id                   uuid primary key default gen_random_uuid(),
  member_id            uuid not null references public.members(id) on delete cascade,
  amount               numeric(12,2) not null,
  month                integer not null check (month between 1 and 12),
  year                 integer not null,
  payment_date         date not null,
  late_penalty_applied boolean not null default false,
  penalty_amount       numeric(12,2) not null default 0,
  total_paid           numeric(12,2) not null,
  created_at           timestamptz default now()
);

-- 3. LOANS
create table if not exists public.loans (
  id                uuid primary key default gen_random_uuid(),
  member_id         uuid not null references public.members(id) on delete cascade,
  principal_amount  numeric(12,2) not null,
  interest_rate     numeric(5,4) not null default 0.20,
  total_interest    numeric(12,2) not null,
  total_amount_due  numeric(12,2) not null,
  amount_repaid     numeric(12,2) not null default 0,
  remaining_balance numeric(12,2) not null,
  issue_date        date not null,
  due_date          date not null,
  status            text not null default 'active' check (status in ('active','paid')),
  created_at        timestamptz default now()
);

-- 4. LOAN REPAYMENTS
create table if not exists public.loan_repayments (
  id                   uuid primary key default gen_random_uuid(),
  loan_id              uuid not null references public.loans(id) on delete cascade,
  member_id            uuid not null references public.members(id) on delete cascade,
  amount_paid          numeric(12,2) not null,
  late_penalty         numeric(12,2) not null default 0,
  total_paid           numeric(12,2) not null,
  repayment_date       date not null,
  late_penalty_applied boolean not null default false,
  created_at           timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Only authenticated users can access data
-- ============================================================

alter table public.members          enable row level security;
alter table public.contributions    enable row level security;
alter table public.loans            enable row level security;
alter table public.loan_repayments  enable row level security;

-- Policies: allow all operations for authenticated users
create policy "auth_all_members"         on public.members         for all to authenticated using (true) with check (true);
create policy "auth_all_contributions"   on public.contributions   for all to authenticated using (true) with check (true);
create policy "auth_all_loans"           on public.loans           for all to authenticated using (true) with check (true);
create policy "auth_all_repayments"      on public.loan_repayments for all to authenticated using (true) with check (true);

-- ============================================================
-- OPTIONAL: Seed a test member
-- ============================================================
-- insert into public.members (first_name, last_name, phone_number, email, join_date)
-- values ('Thabo', 'Mokoena', '+266 5000 0000', 'thabo@example.com', current_date);
