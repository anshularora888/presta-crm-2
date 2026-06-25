-- ============================================================================
-- PRESTA Academy CRM — Row Level Security
-- File 2 of 3: 02_policies.sql
-- Run this SECOND, after 01_schema.sql.
-- ============================================================================
-- Permission model (single-tenant):
--   * Every authenticated staff member can READ all operational data.
--   * admin   : full access — insert, update, delete everything, manage profiles.
--   * manager : insert + update operational data; record payments; manage
--               attendance/tasks. CANNOT delete students or leads, and CANNOT
--               modify staff profiles/roles.
--   * Anonymous (not logged in): no access to anything.
-- This makes the admin/manager distinction REAL (enforced in the database),
-- not cosmetic like the original client-side check.
-- ============================================================================

-- Enable RLS on every table. With RLS on and no policy, access is denied by
-- default — so each table below gets explicit policies.
alter table public.profiles     enable row level security;
alter table public.leads        enable row level security;
alter table public.students     enable row level security;
alter table public.attendance   enable row level security;
alter table public.fees         enable row level security;
alter table public.fee_payments enable row level security;
alter table public.tasks        enable row level security;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
-- Any logged-in user may read profiles (needed to show names/team list).
create policy "profiles: read for authenticated"
  on public.profiles for select
  to authenticated
  using (true);

-- A user may update their own profile name (not their role).
-- Role changes are admin-only, handled by the admin policy below.
create policy "profiles: user updates own row"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_user_role());

-- Admins may do anything to profiles (create staff, change roles, remove staff).
create policy "profiles: admin full access"
  on public.profiles for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Helper pattern used below:
--   SELECT  -> any authenticated user
--   INSERT/UPDATE -> any authenticated user (admin or manager)
--   DELETE  -> admin only (for students & leads); admin+manager for the rest
-- ----------------------------------------------------------------------------

-- ===== leads =====
create policy "leads: read"          on public.leads for select to authenticated using (true);
create policy "leads: insert"        on public.leads for insert to authenticated with check (true);
create policy "leads: update"        on public.leads for update to authenticated using (true) with check (true);
create policy "leads: delete admin"  on public.leads for delete to authenticated
  using (public.current_user_role() = 'admin');

-- ===== students =====
create policy "students: read"          on public.students for select to authenticated using (true);
create policy "students: insert"        on public.students for insert to authenticated with check (true);
create policy "students: update"        on public.students for update to authenticated using (true) with check (true);
create policy "students: delete admin"  on public.students for delete to authenticated
  using (public.current_user_role() = 'admin');

-- ===== attendance (operational — managers may fully manage) =====
create policy "attendance: read"   on public.attendance for select to authenticated using (true);
create policy "attendance: insert" on public.attendance for insert to authenticated with check (true);
create policy "attendance: update" on public.attendance for update to authenticated using (true) with check (true);
create policy "attendance: delete" on public.attendance for delete to authenticated using (true);

-- ===== fees =====
create policy "fees: read"          on public.fees for select to authenticated using (true);
create policy "fees: insert"        on public.fees for insert to authenticated with check (true);
create policy "fees: update"        on public.fees for update to authenticated using (true) with check (true);
create policy "fees: delete admin"  on public.fees for delete to authenticated
  using (public.current_user_role() = 'admin');

-- ===== fee_payments (record payments; deletes are admin-only for audit safety) =====
create policy "fee_payments: read"         on public.fee_payments for select to authenticated using (true);
create policy "fee_payments: insert"       on public.fee_payments for insert to authenticated with check (true);
create policy "fee_payments: delete admin" on public.fee_payments for delete to authenticated
  using (public.current_user_role() = 'admin');

-- ===== tasks (operational — managers may fully manage) =====
create policy "tasks: read"   on public.tasks for select to authenticated using (true);
create policy "tasks: insert" on public.tasks for insert to authenticated with check (true);
create policy "tasks: update" on public.tasks for update to authenticated using (true) with check (true);
create policy "tasks: delete" on public.tasks for delete to authenticated using (true);

-- ============================================================================
-- End of 02_policies.sql  —  next run 03_seed.sql (optional demo data)
-- ============================================================================
