# PRESTA Academy CRM — Supabase Integration (run guide)

The app now uses Supabase for authentication and all data. Mock/localStorage
state is gone; only UI preferences (currency, theme) stay in the browser.

## Prerequisites

Complete **Phase A** first (`supabase/SETUP.md`): create the Supabase project,
run the three SQL files, create your staff users, and fill in `.env`.

## Install & run

```bash
# 1. Install dependencies (adds @supabase/supabase-js)
npm install

# 2. Make sure .env has your real Supabase URL + anon key
#    (copy .env.example to .env if you haven't)

# 3. Start the dev server
npm run dev

# 4. Type-check + production build
npm run build
npm run preview
```

Log in with one of the staff accounts you created in Supabase Auth. There are no
demo credentials in the UI anymore — accounts are real.

## What changed (file by file)

New files
- `src/lib/supabase.ts` — Supabase client (reads `VITE_SUPABASE_*` env vars).
- `src/types.ts` — domain types extracted from the store (no circular imports).
- `src/services/leadsService.ts`, `studentsService.ts`, `attendanceService.ts`,
  `feesService.ts`, `tasksService.ts` — CRUD + snake_case↔camelCase mapping.
- `src/services/authService.ts` — login, logout, session restore, profile/role.

Modified files
- `src/store.ts` — same hook names (`useAuthStore`, `useCRMStore`), same arrays
  and method names, but methods are now async and call the services. Auth uses
  Supabase. Only currency/theme/teamList are persisted locally. Added
  `loading`, `error`, `fetchAll`, `clearData`, `recordPayment`, `deleteFee`.
- `src/App.tsx` — restores the session on load (with a loading gate to avoid a
  login flash on refresh) and fetches data once authenticated.
- `src/pages/Login.tsx` — awaits the now-async login; demo-credentials box
  removed.
- `src/pages/Attendance.tsx` — buttons call `markAttendance`, which upserts
  today's record. (The old code silently did nothing when no record existed.)
- `src/pages/Settings.tsx` — "Reset to Demo Data" replaced with "Refresh Data
  from Server"; logout awaits sign-out.
- `src/components/Layout.tsx` — shows a loading bar and an error banner.
- `package.json` — adds `@supabase/supabase-js`.
- `.gitignore` — now ignores `.env`.

## Behaviour notes

- **Roles are enforced in the database** (RLS), not just the UI. A `manager`
  cannot delete students/leads or change roles even if they craft a request.
- **Fee payments**: `paid_amount` and `status` are computed by the database from
  the `fee_payments` audit table. The store exposes `recordPayment(feeId,
  amount, note?)` for when you add a "record payment" control to the Fees page.
  Until then, fees added via the UI start at 0 paid / pending, matching the
  previous behaviour.
- **Attendance** is one record per student per day (DB unique constraint);
  marking again updates the same row.
- **Offline note**: this environment had no network, so `npm install` and the
  production build were not run here. The code targets the documented Supabase
  JS v2 API. If `npm run build` reports any type error, send it over and it'll
  be a quick fix.

## Production checklist

Done in this pass
- Full CRUD UI for all entities: add + edit + delete for leads, students, tasks;
  add + delete for fees; record-payment flow on fees; attendance marking.
- Role-gated destructive actions (delete buttons hidden from managers; RLS
  enforces it server-side regardless).
- Input validation at the service boundary (`src/lib/validation.ts`), including
  payment-not-exceeding-balance.
- Loading bar + dismissible error banner (global), per-form saving states.
- Error boundary around the whole app (`src/components/ErrorBoundary.tsx`).

Optional future hardening
- Pagination/virtualization if any table grows beyond a few hundred rows.
- A payment history view per fee (data already captured in `fee_payments`).
- Audit logging of edits/deletes.
- Automated tests.

## Deployment

1. Push the repo to GitHub (the `.env` stays out — it's gitignored).
2. On Vercel or Netlify, import the repo. Framework preset: Vite. Build command
   `npm run build`, output dir `dist`.
3. In the host's project settings, add the two environment variables
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as your `.env`).
4. Deploy. Supabase is already hosted; no separate backend to deploy.
5. In Supabase, turn on database backups (Project Settings -> Database) and
   review Auth settings (email confirmations on/off).
