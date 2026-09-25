# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

DONG-EUN CONSULTING — a single-page WEB-CRM for a Korea education consulting agency (Uzbekistan). React 18 + Vite + TypeScript + Tailwind, with Supabase (PostgreSQL, Realtime, Storage) as the optional backend.

**All UI copy, enum values, and comments are in Uzbek.** Domain enums (`LeadStatus`, `payment_status`, `StageStatus`, …) are literal Uzbek strings with typographic apostrophes (`‘` U+2018, `’` U+2019), not ASCII `'`. Copy these exactly from `src/types/index.ts` — a mismatched apostrophe silently breaks status matching.

## Commands

```bash
npm install
npm run dev        # Vite dev server, port 5173, host 0.0.0.0
npm run build      # -> dist/
npm run preview
npx tsc --noEmit   # typecheck (there is no typecheck script)
```

There is **no test suite** and no test runner configured. `npm run lint` is defined in `package.json` but ESLint is not installed and there is no config — it fails. Either install ESLint or ignore the script; don't assume lint passes.

Path alias `@/*` → `./src/*` (declared in both `vite.config.ts` and `tsconfig.json` — update both).

## Supabase setup

Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. Apply `supabase/schema.sql` in the Supabase SQL Editor (it is idempotent — `CREATE TABLE IF NOT EXISTS` plus `ALTER TABLE … ADD COLUMN IF NOT EXISTS`, so schema changes are appended as new `ALTER` statements rather than by editing existing `CREATE TABLE` blocks). It also creates the `documents` and `avatars` storage buckets.

**Two SQL files, applied in order:** `supabase/schema.sql` (tables, realtime, buckets — structure only, no seed rows) then `supabase/rls_policies.sql` (the real access rules). Both are idempotent.

`rls_policies.sql` replaces the original `FOR ALL USING (true)` policies. Key invariants:

- Role checks go through `SECURITY DEFINER` helpers — `auth_role()`, `is_staff()`, `is_manager()`, `is_admin()`, `can_see_student(uuid)`. Use these in new policies rather than re-querying `public.users`, or you get infinite policy recursion.
- A user's role lives in `public.users.role`, keyed by the same UUID as their `auth.users` row. **No profile row means `auth_role()` returns NULL and the user can see nothing** — this is the first thing to check when a logged-in user gets empty screens.
- `anon` holds exactly one privilege: `INSERT` on `leads`, for the public consultation form on `/login`. It has no `SELECT` anywhere. Don't widen this.
- `activity_logs` is append-only by design: insert for all authenticated, select for ADMIN, and deliberately no update/delete policy.
- Storage buckets are **private**. `uploadDocumentFile()` / `uploadAvatarFile()` return a storage *path*, not a URL; call `getSignedDocumentUrl()` at render time. Never persist a signed URL — it expires. Paths must stay `<student_id>/…` and `<user_id>/…`, because the storage policies parse the first segment.
- The client must keep `persistSession: true` / `autoRefreshToken: true` in `src/lib/supabase.ts`. With those off the JWT is discarded, `auth.uid()` is NULL server-side, and every query returns zero rows.

## Architecture

### Postgres is the source of truth

Every entity the app renders is a database row. `src/lib/supabase.ts` exports
`isSupabaseConfigured()`; without configuration the app has no data, by design.

localStorage holds exactly four things, none of them application data: the
cached session (`dongeun_auth_user`), the light/dark choice (`dongeun_theme`),
a cache-busting tag (`dongeun_cache_version`), and the remembered login email
(`dongeun_saved_email`, written only after a successful sign-in — never the
password). supabase-js manages its own `dongeun_supabase_auth_token`.
**Do not add data keys back.** The app spent its
early life with each browser as its own database: records existed in one
browser, no two people saw the same catalogue or prices, and staff accounts
could not log in from anywhere.

- `src/lib/cloudSync.ts` holds the one-time migration that lifted the last
  browser-held stores into Postgres and then cleared the retired keys. It runs
  once per browser and is a no-op afterwards.
- Reference data — universities, tariff packages, sales scripts, flashcards,
  quiz questions, Kanban columns — lives in its own tables and is read through
  `src/lib/universities.ts`, `tariffs.ts`, `flashcards.ts`, `quizProgress.ts`.
  None of it is bundled.
- Cross-device sync is `postgres_changes` realtime subscriptions, a
  `window.focus` handler, and a polling `setInterval` in `CentralDataContext`.
  The poll is currently 3 seconds and refetches roughly eleven tables; that is
  aggressive given realtime is already connected, and is worth revisiting.

### Provider nesting

`App.tsx` wraps everything as `AuthProvider → NotificationProvider → CentralDataProvider → BrowserRouter`. This order matters: `NotificationContext` calls `useAuth()`, and `CentralDataContext` calls `useNotifications()`.

### Auth

**Supabase Auth is the only way in.** `AuthContext.login()` takes an email and a
password, calls `signInWithPassword`, then loads the `public.users` profile for
that UUID. A credential with no profile row is signed straight back out rather
than left in a half-authenticated state that shows empty screens.

Logging in needs **two** rows joined by the same UUID: `auth.users` (the
credential) and `public.users` (the profile carrying `role`). A row in one
without the other is not an account. Both are created together by the
`create-staff-user` Edge Function.

Four behaviours were removed and must not come back:

1. A hardcoded `DEMO_USERS` table, plus localStorage employee and student
   fallbacks, any of which authenticated someone with no server session.
2. A `useState` initializer returning `DEMO_USERS.konsultant.user`, which
   silently signed every first-time visitor in as a CONSULTANT.
3. A `useEffect` that signed in with a shared hardcoded password and, on
   failure, called `signUp()` — retrying once a minute forever. It created
   unconfirmed accounts and exhausted the project's auth email quota, which in
   turn blocked genuine password recovery.
4. Passwords compared against localStorage records in the browser.

Account changes go through Edge Functions, because only the `service_role` key
may write to `auth.users` and it must never reach a browser:

- `create-staff-user` — credential + profile together, rolling back the
  credential if the profile insert fails.
- `delete-staff-user` — both halves, so no usable credential is left behind.
- `admin-reset-password` — sets a real password. Without it, editing the
  password field only rewrites a local record while the real credential stays
  as it was.

All three verify the caller is an ADMIN. `ALLOWED_ROLES` in
`create-staff-user` and the `users_role_check` constraint both exclude
`BOSH_RAHBAR` and `RAHBAR`, so those two roles cannot be provisioned even
though `UserRole` carries them; `PROVISIONABLE_ROLES` in `src/lib/supabase.ts`
is the client-side mirror of that list.

New passwords come from `generateTempPassword()` in `src/utils/formatters.ts`
(crypto-random) — never a constant. Verify credential changes against the built
bundle, not just the source:

```bash
npm run build && grep -roE "admin123|talaba123|boshrahbar123|localhost:5173" dist/   # must be empty
```

### Roles and routing

Five roles: `STUDENT`, `CONSULTANT`, `CALL_CENTER`, `DIRECTOR`, `ADMIN`. `App.tsx` declares a large, deliberately redundant route table — each role gets its own path prefix (`/consultant/...`, `/director/...`, `/admin/...`) that often renders the *same* dashboard component with a different `allowedRoles` list on `ProtectedRoute`. Adding a page usually means adding it under several prefixes. `ProtectedRoute` redirects an unauthorized role to `getRolePath(role)` rather than to an error page.

### Domain flow

Lead → `convertLeadToStudent()` → Student + Contract, then per-student **16 roadmap stages** and **14 required documents**, both seeded from the canonical arrays `OFFICIAL_ROADMAP_STAGES` and `OFFICIAL_DOCUMENT_TYPES` in `src/utils/formatters.ts`. Roadmaps and documents are stored as `Record<studentId, …[]>` maps, not flat arrays. Tariff changes go through a request/approve workflow (`submitTariffChangeRequest` → `approveTariffChangeRequest`), and `logActivity()` records mutations to `activity_logs`.

`src/data/universitiesData.ts` holds ~940 lines of seed university data that is inserted into `public.universities` on first Supabase connection if the table is empty.

### Notable dead/partial code

- `public/sw.js` and `public/manifest.json` exist but no service worker is ever registered — PWA support is incomplete.
- `src/services/webhookIntegration.ts` only *parses* Telegram/Instagram payloads into lead shapes; there is no server receiving those webhooks.
- `uploadDocumentFile()` is exported but never called: the `documents` table tracks status while no file ever reaches the bucket.
- Deploy configs exist for both Netlify (`netlify.toml`, `public/_redirects`) and Vercel (`vercel.json`); both just do SPA fallback to `index.html`.

## Styling

Tailwind with a custom `dongeun` color scale (`dongeun-navy`, `dongeun-gold`, `dongeun-royal`, …) in `tailwind.config.js`. Note `dongeun-gold` is actually `#38BDF8` sky blue — the name is historical. Icons are `lucide-react`; conditional classes via `clsx` + `tailwind-merge`.
