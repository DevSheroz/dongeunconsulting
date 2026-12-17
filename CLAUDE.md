# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

DONG-EUN CONSULTING - a single-page WEB-CRM for a Korea education consulting agency (Uzbekistan). React 18 + Vite + TypeScript + Tailwind, with Supabase (PostgreSQL, Realtime, Storage) as the optional backend.

**All UI copy, enum values, and comments are in Uzbek.** Domain enums (`LeadStatus`, `payment_status`, `StageStatus`, …) are literal Uzbek strings with typographic apostrophes (`‘` U+2018, `’` U+2019), not ASCII `'`. Copy these exactly from `src/types/index.ts` - a mismatched apostrophe silently breaks status matching.

## Commands

```bash
npm install
npm run dev        # Vite dev server, port 5173, host 0.0.0.0
npm run build      # -> dist/
npm run preview
npx tsc --noEmit   # typecheck (there is no typecheck script)
```

There is **no test suite** and no test runner configured. `npm run lint` is defined in `package.json` but ESLint is not installed and there is no config - it fails. Either install ESLint or ignore the script; don't assume lint passes.

Path alias `@/*` → `./src/*` (declared in both `vite.config.ts` and `tsconfig.json` - update both).

## Supabase setup

Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. Apply `supabase/schema.sql` in the Supabase SQL Editor (it is idempotent - `CREATE TABLE IF NOT EXISTS` plus `ALTER TABLE … ADD COLUMN IF NOT EXISTS`, so schema changes are appended as new `ALTER` statements rather than by editing existing `CREATE TABLE` blocks). It also creates the `documents` and `avatars` storage buckets.

**Six SQL files, applied in order** (the sixth, `supabase/student_onboarding.sql`, comes last - see "Student first sign-in" below): `supabase/schema.sql` (tables, realtime, buckets - structure only, no policies), then `supabase/rls_policies.sql` (every access rule), then `supabase/mfa.sql` (backup codes, 2FA audit trail, the admin-2FA switch), then `supabase/retention.sql` (the pg_cron job pruning old activity logs), then `supabase/maintenance_notice.sql` (the maintenance-fee banner, switched on and off by hand; only the dev.sheroz@gmail.com account, pinned by UUID (on a 2FA session once it has a verified factor), can hide or restore it, checked in `set_maintenance_notice()`). All idempotent. Re-running `rls_policies.sql` drops the policy `mfa.sql` creates, so always re-run `mfa.sql` after it.

**Never put a policy in `schema.sql`.** Until 2026-09-28 it created `FOR ALL TO authenticated USING (true)` policies ("authorization is enforced in the UI"), and `rls_policies.sql` had never been applied. Permissive policies OR together, so in production any signed-in STUDENT could read every passport and payment, and delete-then-reinsert their own `public.users` row as ADMIN - which every ADMIN-gated Edge Function then trusted. Section 0 of `rls_policies.sql` drops *every* policy in `public` before recreating them, so a stray permissive one cannot survive a re-run.

Key invariants:

- Role checks go through `SECURITY DEFINER` helpers - `auth_role()`, `is_staff()`, `is_manager()`, `is_admin()`, `can_read_all()`, `is_accountant()`, `can_see_student(uuid)`. Use these in new policies rather than re-querying `public.users`, or you get infinite policy recursion.
- **ACCOUNTANT (Buxgalter) is read-only.** It sees what ADMIN sees (not the Xavfsizlik page, Murojaatlar or the 2FA audit trail) and changes nothing. In the database: SELECT rules ask `can_read_all()` (staff + ACCOUNTANT); write rules ask `is_staff()`/`is_manager()`/`is_admin()`, none of which include ACCOUNTANT - never add it to a write check. In the UI: `useCanEdit()` (`src/hooks/useCanEdit.ts`) hides create/edit/delete controls, and `CentralDataContext` refuses every mutation for read-only roles (`src/lib/permissions.ts`) as a backstop. A new page or button that changes data must check `useCanEdit()`; a new table's SELECT rule should use `can_read_all()` where staff read it.
- A user's role lives in `public.users.role`, keyed by the same UUID as their `auth.users` row. **No profile row means `auth_role()` returns NULL and the user can see nothing** - this is the first thing to check when a logged-in user gets empty screens.
- `anon` holds exactly one privilege: `INSERT` on `leads`, for the public consultation form (`/apply`, also served at every path of `apply.*` hosts). It has no `SELECT` anywhere. Don't widen this.
- `activity_logs` is append-only by design: insert for all authenticated (`user_id` defaults to and must equal `auth.uid()`), select for ADMIN, DIRECTOR and ACCOUNTANT, no update/delete privilege at all. The only deletion is the nightly `prune-activity-logs` pg_cron job (`retention.sql`), which drops rows older than 6 months. The client syncs just the newest 50 rows plus a count; `/admin/activity` pages the rest server-side.
- `public.users` has no INSERT/DELETE for `authenticated`, and `role`/`id`/`created_at` are not in its column-level UPDATE grant. Accounts and roles change only through the Edge Functions.
- `leads.updated_at` belongs to the database: the `leads_stamp_updated_at` trigger overwrites whatever a client sends and keeps the old value when a save changes nothing. Adding or completing a follow-up also moves it (`follow_ups_touch_lead`). The lead card's "Yangilandi" line and its red warning (3+ days untouched) read this column.
- A STUDENT may update their own `students` row, but the `students_guard_self_update` trigger rejects any change other than `avatar_url`.
- Staff (all four roles) and ACCOUNTANT read all students; narrowing CONSULTANT to their own students is an open follow-up.
- Storage buckets are **private**. `uploadDocumentFile()` / `uploadAvatarFile()` return a storage *path*, not a URL; call `getSignedDocumentUrl()` at render time. Never persist a signed URL - it expires. Paths must stay `<student_id>/…` and `<user_id>/…`, because the storage policies parse the first segment.
- **Files never go into a table row.** Upload to a bucket and store the path. No base64 / `data:` URLs in any column: staff avatars were once saved that way, and one 768 KB photo was re-downloaded by every staff browser on each sync. `users.avatar_url`, `students.avatar_url` and `documents.file_url` carry `CHECK` constraints (`*_not_inline`, end of `schema.sql`) that reject `data:` and `blob:` values, and `activity_logs_no_inline_files` does the same for logged before/after records; give any new file column the same constraint.
- The client must keep `persistSession: true` / `autoRefreshToken: true` in `src/lib/supabase.ts`. With those off the JWT is discarded, `auth.uid()` is NULL server-side, and every query returns zero rows.

## Architecture

### Postgres is the source of truth

Every entity the app renders is a database row. `src/lib/supabase.ts` exports
`isSupabaseConfigured()`; without configuration the app has no data, by design.

localStorage holds exactly four things, none of them application data: the
cached session (`dongeun_auth_user`), a cache-busting tag
(`dongeun_cache_version`), the remembered login email
(`dongeun_saved_email`, written only after a successful sign-in - never the
password), and the light/dark choice (`dongeun_theme`, see Styling). supabase-js manages its own `dongeun_supabase_auth_token`.
**Do not add data keys back.** The app spent its
early life with each browser as its own database: records existed in one
browser, no two people saw the same catalogue or prices, and staff accounts
could not log in from anywhere.

- `src/lib/cloudSync.ts` holds the one-time migration that lifted the last
  browser-held stores into Postgres and then cleared the retired keys. It runs
  once per browser and is a no-op afterwards.
- Reference data - universities, tariff packages, sales scripts, flashcards,
  quiz questions, Kanban columns - lives in its own tables and is read through
  `src/lib/universities.ts`, `tariffs.ts`, `flashcards.ts`, `quizProgress.ts`.
  None of it is bundled.
- Cross-device sync is `postgres_changes` realtime subscriptions, plus a
  full re-sync in `CentralDataContext` on window focus, when the tab becomes
  visible, after realtime reconnects (it does not replay missed events), and
  every 5 minutes while visible (`FALLBACK_SYNC_MS`). Hidden tabs never poll.
  It used to poll every 3 seconds, refetching nine tables per open tab, which
  used most of the free plan's 5 GB monthly egress. Keep new tables on
  realtime rather than shortening the interval.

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
   failure, called `signUp()` - retrying once a minute forever. It created
   unconfirmed accounts and exhausted the project's auth email quota, which in
   turn blocked genuine password recovery.
4. Passwords compared against localStorage records in the browser.

Account changes go through Edge Functions, because only the `service_role` key
may write to `auth.users` and it must never reach a browser:

- `create-staff-user` - credential + profile together, rolling back the
  credential if the profile insert fails.
- `delete-staff-user` - both halves, so no usable credential is left behind.
- `admin-reset-password` - sets a real password. Without it, editing the
  password field only rewrites a local record while the real credential stays
  as it was.

All three verify the caller is an ADMIN.

The help desk ("Yordam" in the top bar, `src/components/layout/admin/HelpDesk.tsx`) goes through `help-desk`: it saves a `support_requests` row stamped with the caller from the JWT (the API has no insert path; only ADMIN reads and resolves) and posts it to Telegram. Secrets: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_IDS` (comma-separated; each recipient must have pressed Start on the bot). A Telegram failure still saves the row. An optional screenshot is uploaded by the browser to the private `support` bucket under `<user_id>/` (only ADMIN reads it); the function checks the path is the caller's own, stores it in `screenshot_path`, and sends it to Telegram as a reply photo. Admins handle reports on `/admin/requests` (Murojaatlar). `ALLOWED_ROLES` in
`create-staff-user` and the `users_role_check` constraint both exclude
`BOSH_RAHBAR` and `RAHBAR`, so those two roles cannot be provisioned even
though `UserRole` carries them; `PROVISIONABLE_ROLES` in `src/lib/supabase.ts`
is the client-side mirror of that list.

New passwords come from `generateTempPassword()` in `src/utils/formatters.ts`
(crypto-random) - never a constant. Verify credential changes against the built
bundle, not just the source:

```bash
npm run build && grep -roE "admin123|talaba123|boshrahbar123|localhost:5173" dist/   # must be empty
```

### Two-factor authentication

TOTP is Supabase Auth's own (`supabase.auth.mfa.*`, wrapped in `src/lib/mfa.ts`). A session that passed TOTP has `aal: 'aal2'` in its JWT.

- **Enforcement is server-side.** When `security_settings.enforce_admin_mfa` is true, `auth_role()` returns NULL for an ADMIN whose JWT is not aal2, so RLS shows them nothing. The Edge Functions resolve the caller's role with `callerClient.rpc('auth_role')` for the same reason - never read the caller's role with the service key, or 2FA is bypassed there. `ProtectedRoute` sending such an admin to `/setup-2fa` is only navigation.
- The switch is `set_admin_mfa_enforced()` (Admin → Settings). It requires the caller to be on aal2 in both directions, and refuses to turn on while any ADMIN lacks a verified factor.
- `login()` returns `mfaRequired` for anyone with a verified factor and holds the profile back until `verifyMfa()`. A reload mid-challenge signs out.
- Backup codes: `mfa-backup-codes` Edge Function. Stored as SHA-256 hashes in `mfa_backup_codes` (no API access at all). `generate` requires aal2; `redeem` (5 failures / 15 min per user, 20 per IP) deletes the user's TOTP factors so they can sign in and re-enrol. Events go to `auth_security_events` (ADMIN-readable).

### Student first sign-in

`ProtectedRoute` sends a STUDENT to `/welcome` (`StudentOnboardingPage`) until they have (1) accepted the privacy policy - scrolled to the end, ticked the box - and (2) replaced the staff-issued password; `onboardingStep()` in `src/lib/onboarding.ts` decides. Both are recorded on `public.users` by `supabase/student_onboarding.sql`: `privacy_version`/`privacy_accepted_at` only through `accept_privacy_policy()`, and `password_changed_at` only by a trigger on `auth.users` when the credential really changes. `admin-reset-password` clears `password_changed_at`, so any staff-set password must be replaced again. Neither column is in the users UPDATE grant - keep it that way. The policy text lives in `src/components/public/PrivacyPolicy.tsx` (also shown on `/apply`); when it changes, raise `PRIVACY_POLICY_VERSION` and every student accepts again. The gate is skipped while the columns are missing (`undefined` in the profile), so apply the SQL before deploying. There is no self-service password reset: student emails are typed by staff and never verified, so "Parolni unutdingizmi?" on the login page only tells the student to contact their consultant. Don't add `resetPasswordForEmail` until emails are verified and a custom SMTP provider is configured.

### Login protection

Sign-in, sign-up and OTP endpoints are Supabase Auth's, not ours; their rate limits and CAPTCHA are configured in the dashboard (Authentication → Rate Limits / Attack Protection). The Turnstile widget (`src/components/auth/Turnstile.tsx`) renders only when `VITE_TURNSTILE_SITE_KEY` is set - deploy that **before** enabling CAPTCHA in Supabase, or every sign-in fails. The login page's doubling delay after 3 failures is UX, not a control. Per-account lockout needs the Password Verification Hook, which is Teams/Enterprise only; the project is on Free.

The session JWT lives in localStorage because supabase-js must attach it to every PostgREST/Storage/Realtime call from the browser; an httpOnly cookie would need a server proxying all of them. The mitigation is the CSP in `vercel.json` (mirrored in `netlify.toml`) - keep `script-src` free of `'unsafe-inline'`, and add any new external origin there or it will be blocked in production.

### Roles and routing

Six roles: `STUDENT`, `CONSULTANT`, `CALL_CENTER`, `DIRECTOR`, `ADMIN`, `ACCOUNTANT` (read-only; lands on `/admin` and is on every ADMIN route except `/admin/settings` and `/admin/requests`). `App.tsx` declares a large, deliberately redundant route table - each role gets its own path prefix (`/consultant/...`, `/director/...`, `/admin/...`) that often renders the *same* dashboard component with a different `allowedRoles` list on `ProtectedRoute`. Adding a page usually means adding it under several prefixes. `ProtectedRoute` redirects an unauthorized role to `getRolePath(role)` rather than to an error page.

### Domain flow

Lead → `convertLeadToStudent()` → Student + Contract, then per-student **16 roadmap stages** and **14 required documents**, both seeded from the canonical arrays `OFFICIAL_ROADMAP_STAGES` and `OFFICIAL_DOCUMENT_TYPES` in `src/utils/formatters.ts`. Roadmaps and documents are stored as `Record<studentId, …[]>` maps, not flat arrays. Tariff changes go through a request/approve workflow (`submitTariffChangeRequest` → `approveTariffChangeRequest`), and `logActivity()` records mutations to `activity_logs`.

`src/data/universitiesData.ts` holds ~940 lines of seed university data that is inserted into `public.universities` on first Supabase connection if the table is empty.

### Notable dead/partial code

- `public/sw.js` and `public/manifest.json` exist but no service worker is ever registered - PWA support is incomplete.
- `src/services/webhookIntegration.ts` only *parses* Telegram/Instagram payloads into lead shapes; there is no server receiving those webhooks.
- `uploadDocumentFile()` is exported but never called: the `documents` table tracks status while no file ever reaches the bucket.
- Deploy configs exist for both Netlify (`netlify.toml`, `public/_redirects`) and Vercel (`vercel.json`); both just do SPA fallback to `index.html`.

## Styling

Every signed-in role uses one frame, `AdminShell` (mounted by `MainLayout`); design tokens live in `src/components/layout/admin/adminUi.ts`. Icons are `lucide-react`.

**Colours and dark mode.** Brand colours are named tokens - `bg-brand`, `text-ink`, `border-line`, `bg-canvas`, `bg-brand-tint`, `text-danger` … - never hex values in class names. Tokens and the Tailwind palette families in use both resolve to CSS variables in `src/theme.css`, generated by `node scripts/generate-theme.mjs` from `theme.config.js` (which `tailwind.config.js` also reads). Dark mode is the `dark` class on `<html>`, set by `src/lib/theme.ts` (light by default; dark only via the top-bar switch). So a new screen gets dark mode for free if it uses tokens and palette classes; a new hex colour, palette family or token must be added to `theme.config.js` and the generator re-run. Backgrounds, text and borders have separate dark values, so `text-emerald-700` lightens while `bg-emerald-700` stays dark. `bg-white` is the card surface and turns dark; use `bg-[#fff]` for anything that must stay white (a QR code). The legacy `dongeun-*` scale (`dongeun-gold` is actually sky blue) does not switch.
