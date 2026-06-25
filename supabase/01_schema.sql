-- ============================================================================
-- PRESTA Academy CRM — Schema (single-tenant)
-- File 1 of 3: 01_schema.sql
-- Run this FIRST in the Supabase SQL Editor.
-- ============================================================================
-- This file creates:
--   * Enum types matching the app's TypeScript union types
--   * profiles      (staff users + role, linked 1:1 to auth.users)
--   * leads, students, attendance, fees, tasks  (mirror the app interfaces)
--   * fee_payments  (immutable payment history — money is never overwritten)
--   * a trigger that auto-creates a profile row when a user signs up
--   * updated_at maintenance triggers
-- RLS policies live in file 2 (02_policies.sql). Seed data lives in file 3.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Extensions
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto";   -- for gen_random_uuid()

-- ----------------------------------------------------------------------------
-- 1. Enum types (mirror the TS union types in src/store.ts)
-- ----------------------------------------------------------------------------
create type user_role        as enum ('admin', 'manager');
create type lead_source       as enum ('google', 'referral', 'social', 'direct');
create type lead_status       as enum ('new', 'contacted', 'qualified', 'converted');
create type student_status     as enum ('active', 'inactive', 'completed');
create type attendance_status  as enum ('present', 'absent', 'late', 'excused');
create type fee_status         as enum ('pending', 'partial', 'paid', 'overdue');
create type task_priority      as enum ('low', 'medium', 'high');
create type task_status        as enum ('todo', 'inprogress', 'done');

-- ----------------------------------------------------------------------------
-- 2. profiles — one row per staff user, linked to Supabase Auth
-- ----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text        not null default 'Staff User',
  email       text        not null,
  role        user_role   not null default 'manager',
  created_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Staff accounts. id matches auth.users.id. Role drives permissions via RLS.';

-- Auto-create a profile whenever a new auth user is created.
-- Role/name can be passed at signup time via user_metadata; defaults otherwise.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', 'Staff User'),
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'manager')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: returns the role of the current authenticated user.
-- Used inside RLS policies. SECURITY DEFINER so it can read profiles
-- without being blocked by profiles' own RLS.
create or replace function public.current_user_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ----------------------------------------------------------------------------
-- 3. updated_at helper (kept for tables that track modification time)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. leads
-- ----------------------------------------------------------------------------
create table public.leads (
  id          uuid primary key default gen_random_uuid(),
  name        text         not null,
  email       text         not null,
  phone       text         not null,
  source      lead_source  not null default 'direct',
  status      lead_status  not null default 'new',
  value       numeric(12,2) not null default 0,
  created_at  timestamptz  not null default now(),
  updated_at  timestamptz  not null default now()
);
create trigger leads_set_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();
create index leads_status_idx on public.leads(status);
create index leads_created_at_idx on public.leads(created_at desc);

-- ----------------------------------------------------------------------------
-- 5. students
-- ----------------------------------------------------------------------------
create table public.students (
  id              uuid primary key default gen_random_uuid(),
  name            text           not null,
  email           text           not null,
  phone           text           not null,
  course          text           not null,
  batch           text           not null,
  guardian        text           not null default '',
  guardian_phone  text           not null default '',
  status          student_status not null default 'active',
  enrollment_date date           not null default current_date,
  created_at      timestamptz    not null default now(),
  updated_at      timestamptz    not null default now()
);
create trigger students_set_updated_at
  before update on public.students
  for each row execute function public.set_updated_at();
create index students_status_idx on public.students(status);

-- ----------------------------------------------------------------------------
-- 6. attendance
-- ----------------------------------------------------------------------------
create table public.attendance (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid              not null references public.students(id) on delete cascade,
  student_name text              not null,  -- denormalized for fast display (matches current UI)
  date         date              not null default current_date,
  status       attendance_status not null default 'present',
  created_at   timestamptz       not null default now(),
  -- one attendance record per student per day
  unique (student_id, date)
);
create index attendance_student_idx on public.attendance(student_id);
create index attendance_date_idx on public.attendance(date desc);

-- ----------------------------------------------------------------------------
-- 7. fees  (paid_amount is a running total kept in sync by fee_payments)
-- ----------------------------------------------------------------------------
create table public.fees (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid          not null references public.students(id) on delete cascade,
  student_name text          not null,  -- denormalized for display
  amount       numeric(12,2) not null check (amount >= 0),
  due_date     date          not null,
  paid_amount  numeric(12,2) not null default 0 check (paid_amount >= 0),
  status       fee_status    not null default 'pending',
  description  text          not null default '',
  created_at   timestamptz   not null default now(),
  updated_at   timestamptz   not null default now()
);
create trigger fees_set_updated_at
  before update on public.fees
  for each row execute function public.set_updated_at();
create index fees_student_idx on public.fees(student_id);
create index fees_status_idx on public.fees(status);

-- ----------------------------------------------------------------------------
-- 8. fee_payments  (immutable audit trail — every payment recorded separately)
-- ----------------------------------------------------------------------------
-- Rationale: money should never be silently overwritten. Each payment is a row.
-- The fees.paid_amount running total is updated automatically by the trigger
-- below, and fees.status is recomputed. This is the foundation for task #9.
create table public.fee_payments (
  id          uuid primary key default gen_random_uuid(),
  fee_id      uuid          not null references public.fees(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  paid_at     timestamptz   not null default now(),
  recorded_by uuid          references public.profiles(id),
  note        text          not null default ''
);
create index fee_payments_fee_idx on public.fee_payments(fee_id);

-- Recompute fees.paid_amount and fees.status after any payment insert/delete.
create or replace function public.recompute_fee_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_fee uuid := coalesce(new.fee_id, old.fee_id);
  total_paid numeric(12,2);
  fee_amount numeric(12,2);
  fee_due    date;
begin
  select coalesce(sum(amount), 0) into total_paid
    from public.fee_payments where fee_id = target_fee;

  select amount, due_date into fee_amount, fee_due
    from public.fees where id = target_fee;

  update public.fees
     set paid_amount = total_paid,
         status = case
           when total_paid >= fee_amount then 'paid'
           when total_paid > 0           then 'partial'
           when fee_due < current_date   then 'overdue'
           else 'pending'
         end
   where id = target_fee;

  return null;
end;
$$;

create trigger fee_payments_recompute
  after insert or delete on public.fee_payments
  for each row execute function public.recompute_fee_totals();

-- ----------------------------------------------------------------------------
-- 9. tasks
-- ----------------------------------------------------------------------------
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text          not null,
  description text          not null default '',
  assignee    text          not null default '',
  due_date    date,
  priority    task_priority not null default 'medium',
  status      task_status   not null default 'todo',
  created_at  timestamptz   not null default now(),
  updated_at  timestamptz   not null default now()
);
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();
create index tasks_status_idx on public.tasks(status);

-- ============================================================================
-- End of 01_schema.sql  —  next run 02_policies.sql
-- ============================================================================
