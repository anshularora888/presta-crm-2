# PRESTA Academy CRM — Phase A Setup (Supabase)

This sets up the database, authentication, and security. After this, the app
still runs on its current localStorage store — wiring the app to Supabase is
Phase C. Nothing here changes your frontend yet.

You will do everything in the Supabase dashboard plus one local `.env` file.
Budget ~20 minutes.

---

## 1. Create the Supabase project

1. Go to https://supabase.com and sign in (free tier is enough for one academy).
2. Click **New project**. Pick a name (e.g. `presta-crm`), set a strong
   **database password** (save it somewhere safe — you won't need it for the
   app, but you'll want it for direct DB access), and choose the region
   closest to Patiala (e.g. **Mumbai / ap-south-1**) for lowest latency.
3. Wait ~2 minutes for provisioning.

## 2. Run the SQL files (in order)

In the dashboard left sidebar, open **SQL Editor** -> **New query**, then run
each file's contents in this exact order. Paste the file, click **Run**, confirm
"Success" before moving on.

1. `supabase/01_schema.sql`  — tables, enums, triggers
2. `supabase/02_policies.sql` — Row Level Security
3. *(seed comes later — step 4)*

If a run fails, read the error, fix, and re-run. To start completely over, run
`drop schema public cascade; create schema public;` then re-run from file 1.

## 3. Create your staff users

Auth users are created through Supabase Auth, not SQL. The signup trigger from
file 1 auto-creates each user's `profiles` row.

**Option A — Dashboard (simplest):**
1. Left sidebar -> **Authentication** -> **Users** -> **Add user** ->
   **Create new user**.
2. Create the admin:
   - Email: `admin@presta.crm`  (or a real address you control)
   - Password: choose a strong password
   - Tick **Auto Confirm User** (so no email verification is needed)
3. Create the manager the same way (e.g. `manager@presta.crm`).

By default both get the role `manager` (the trigger's default). Promote the
admin by running this in the SQL Editor:

```sql
update public.profiles
set role = 'admin', name = 'Admin User'
where email = 'admin@presta.crm';

update public.profiles
set name = 'Manager User'
where email = 'manager@presta.crm';
```

**Option B — set role at creation:** if you create users via the API/SDK later,
pass `{ data: { name: '...', role: 'admin' } }` as user metadata and the trigger
will apply it automatically.

> Email confirmation: for a small internal tool you can disable it under
> **Authentication -> Sign In / Providers -> Email -> Confirm email = off**, or
> just keep using **Auto Confirm User** when creating accounts manually.

## 4. (Optional) Seed demo data

Once at least the students exist conceptually, run `supabase/03_seed.sql` in the
SQL Editor to load the same demo leads/students/fees/tasks the app ships with.
Skip this if you want to start empty and enter real data.

## 5. Get your API keys into `.env`

1. Dashboard -> **Project Settings** -> **API Keys**. Copy the **Project URL**
   and the **anon / public** key.
2. In the project root, copy the template and fill it in:
   ```bash
   cp .env.example .env
   ```
3. Edit `.env`:
   ```
   VITE_SUPABASE_URL=https://your-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
4. `.env` is already gitignored — never commit it. The **anon** key is safe in
   the browser (RLS protects the data). **Never** use the `service_role` key in
   the frontend.

## 6. Verify

In the SQL Editor, confirm the tables and a profile exist:

```sql
select tablename from pg_tables where schemaname = 'public' order by tablename;
-- expect: attendance, fee_payments, fees, leads, profiles, students, tasks

select email, role from public.profiles;
-- expect your admin (role=admin) and manager (role=manager)
```

If both queries return what's expected, Phase A is done.

---

## What's set up after Phase A

- Postgres tables mirroring the app's data model, with foreign keys.
- Real authentication (Supabase Auth) replacing the hardcoded login.
- Row Level Security making admin vs manager a real, database-enforced
  distinction — managers cannot delete students/leads or change roles.
- A `fee_payments` audit trail so payments are recorded, never overwritten;
  `fees.paid_amount` and `status` update automatically.
- Environment configuration with secrets kept out of git.

## What is intentionally NOT done yet (later phases)

- The app still reads/writes localStorage via Zustand — **Phase C** swaps the
  store internals to call Supabase (your pages won't change).
- Loading/error states for async data — **Phase C**.
- Login page still shows demo credentials — removed in **Phase B**.
- Deployment & build config — **Phase E**.
