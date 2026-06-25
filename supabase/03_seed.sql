-- ============================================================================
-- PRESTA Academy CRM — Seed Data (optional)
-- File 3 of 3: 03_seed.sql
-- Run this THIRD, AFTER you have created your staff users (see instructions).
-- Mirrors the demo data in src/store.ts so the app looks identical on first run.
-- Safe to skip if you want to start with an empty database.
-- ============================================================================
-- NOTE: This seeds operational data only (leads, students, fees, etc.).
-- Staff USERS are created through Supabase Auth, not here — see the setup
-- instructions. Profiles are created automatically by the signup trigger.
-- ============================================================================

-- ----- leads -----
insert into public.leads (name, email, phone, source, status, value) values
  ('Priya Singh',  'priya@example.com',  '9876543210', 'google',   'new',       5000),
  ('Rahul Gupta',  'rahul@example.com',  '9876543211', 'referral', 'contacted', 7500),
  ('Anjali Verma', 'anjali@example.com', '9876543212', 'social',   'qualified', 10000);

-- ----- students (capture generated IDs for use in attendance & fees) -----
with s as (
  insert into public.students
    (name, email, phone, course, batch, guardian, guardian_phone, status, enrollment_date)
  values
    ('Divya Patel', 'divya@example.com', '9876543220', 'Beauty Therapy',  'Batch A', 'Mr. Patel',  '9876543225', 'active', '2024-01-15'),
    ('Neha Kumar',  'neha@example.com',  '9876543221', 'Makeup Artistry', 'Batch B', 'Mrs. Kumar', '9876543226', 'active', '2024-02-10')
  returning id, name
)
-- ----- attendance for today -----
insert into public.attendance (student_id, student_name, date, status)
select id, name, current_date, 'present' from s;

-- ----- fees + payment history -----
-- Fee 1: Divya — fully paid (15000 paid). Insert fee, then a payment that the
-- trigger will use to set paid_amount=15000 and status='paid'.
with f1 as (
  insert into public.fees (student_id, student_name, amount, due_date, description)
  select id, name, 15000, '2024-06-30', 'Month 1'
  from public.students where email = 'divya@example.com'
  returning id
)
insert into public.fee_payments (fee_id, amount, note)
select id, 15000, 'Initial seed payment' from f1;

-- Fee 2: Neha — partially paid (10000 of 15000). Trigger sets status='partial'.
with f2 as (
  insert into public.fees (student_id, student_name, amount, due_date, description)
  select id, name, 15000, '2024-06-30', 'Month 1'
  from public.students where email = 'neha@example.com'
  returning id
)
insert into public.fee_payments (fee_id, amount, note)
select id, 10000, 'Partial seed payment' from f2;

-- ----- tasks -----
insert into public.tasks (title, description, assignee, due_date, priority, status) values
  ('Follow up with Priya Singh', 'Schedule demo class',          'Manager', current_date + 2, 'high',   'todo'),
  ('Prepare batch schedule',     'Create schedule for Batch C',  'Admin',   current_date + 5, 'medium', 'inprogress');

-- ============================================================================
-- End of 03_seed.sql
-- ============================================================================
