-- =====================================================================
-- DONG-EUN CONSULTING - ROW LEVEL SECURITY
--
-- The ONLY place access rules live. schema.sql is structure only; run this
-- file after it. Idempotent: safe to re-run.
--
-- WHY THIS FILE WAS REWRITTEN (2026-09-28)
--   schema.sql used to create "FOR ALL TO authenticated USING (true)" policies
--   with the comment "authorization is enforced in the UI". Postgres ORs
--   permissive policies together, so those blanket policies overrode every
--   narrower rule. In production that meant any signed-in STUDENT could:
--     * read every student's passport_info, every payment and contract;
--     * DELETE their own public.users row and INSERT it back with
--       role = 'ADMIN', after which every ADMIN-gated Edge Function (password
--       reset, role change, account deletion) accepted them;
--     * read and delete activity_logs, erasing the audit trail.
--   The UI hid the buttons; the REST API did not care. Section 0 drops every
--   one of those policies by name.
--
-- ROLE MATRIX AS IMPLEMENTED
--   anon          INSERT on leads (the public consultation form). Nothing else.
--   (no profile)  Nothing. auth_role() is NULL, so every check below fails.
--   STUDENT       own users row, own students row (avatar only is writable),
--                 own contract / payments / roadmap / documents / tariff
--                 requests, notifications addressed to them, reference data.
--   CONSULTANT,
--   CALL_CENTER   the CRM: leads, students, contracts, payments, documents,
--                 follow-ups, groups, expenses, reference data.
--   DIRECTOR      as staff, plus the destructive/financial deletes, and reads
--                 activity_logs.
--   ADMIN         everything, plus activity_logs and other users' profiles.
--   ACCOUNTANT    reads what ADMIN reads (activity_logs and help-desk reports
--                 included, not the 2FA audit trail) and writes nothing but
--                 its own profile, notification read-marks and help-desk
--                 reports. Every read rule below asks can_read_all(); every
--                 write rule asks is_staff()/is_manager()/is_admin(), none of
--                 which include ACCOUNTANT. Keep it that way: never add
--                 ACCOUNTANT to a write check.
--
--   Staff-wide read of students is deliberate for now: the call centre
--   converts leads and every staff dashboard lists all students. Narrowing
--   CONSULTANT to their own students is a follow-up, not a security hole of
--   the same class as the above.
--
-- ACCOUNTS
--   public.users has no INSERT/DELETE for authenticated at all. Accounts are
--   created and removed only by the create-staff-user / delete-staff-user Edge
--   Functions (service_role). `role` is not writable by authenticated either;
--   it changes only via admin-update-role.
--
-- ADMIN 2FA
--   auth_role() returns NULL for an ADMIN whose session has not passed TOTP
--   (JWT aal <> 'aal2') once security_settings.enforce_admin_mfa is true. That
--   one switch closes the whole database and every Edge Function (they ask
--   auth_role() too) to a password-only admin session.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. DROP THE BLANKET POLICIES (and anything this file created before)
-- ---------------------------------------------------------------------
do $$
declare
  p record;
begin
  for p in
    select schemaname, tablename, policyname
      from pg_policies
     where schemaname = 'public'
        or (schemaname = 'storage' and tablename = 'objects'
            and (policyname like 'documents\_%' or policyname like 'avatars\_%'
                 or policyname like 'support\_%'
                 or policyname like 'Public %'))
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 1. SECURITY SETTINGS
-- One row. Not readable through the API; exposed only via admin_mfa_enforced().
-- ---------------------------------------------------------------------
create table if not exists public.security_settings (
  id                boolean primary key default true check (id),
  enforce_admin_mfa boolean not null default false,
  updated_at        timestamptz not null default now()
);
insert into public.security_settings (id) values (true) on conflict (id) do nothing;
alter table public.security_settings enable row level security;
revoke all on public.security_settings from anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. HELPER FUNCTIONS
--
-- SECURITY DEFINER so they are not themselves subject to RLS (a policy on
-- public.users that reads public.users would otherwise recurse forever).
-- search_path = '' forces fully-qualified names. auth.uid() / auth.jwt() are
-- wrapped in scalar sub-selects so Postgres evaluates them once per statement.
-- ---------------------------------------------------------------------
create or replace function public.admin_mfa_enforced()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce((select enforce_admin_mfa from public.security_settings where id), false)
$fn$;

create or replace function public.auth_role()
returns text language sql stable security definer set search_path = '' as $fn$
  select case
           when u.role = 'ADMIN'
            and public.admin_mfa_enforced()
            and coalesce((select auth.jwt()) ->> 'aal', 'aal1') <> 'aal2'
           then null
           else u.role
         end
    from public.users u
   where u.id = (select auth.uid())
$fn$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(public.auth_role() in ('CONSULTANT','CALL_CENTER','DIRECTOR','ADMIN'), false)
$fn$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(public.auth_role() in ('DIRECTOR','ADMIN'), false)
$fn$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(public.auth_role() = 'ADMIN', false)
$fn$;

-- Read access to the whole CRM: staff, plus the read-only ACCOUNTANT. Use it
-- in SELECT rules only - it is not a write permission.
create or replace function public.can_read_all()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(public.auth_role() in ('CONSULTANT','CALL_CENTER','DIRECTOR','ADMIN','ACCOUNTANT'), false)
$fn$;

create or replace function public.is_accountant()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce(public.auth_role() = 'ACCOUNTANT', false)
$fn$;

create or replace function public.my_consultant_id()
returns uuid language sql stable security definer set search_path = '' as $fn$
  select id from public.consultants where user_id = (select auth.uid()) limit 1
$fn$;

create or replace function public.my_student_id()
returns uuid language sql stable security definer set search_path = '' as $fn$
  select id from public.students where user_id = (select auth.uid()) limit 1
$fn$;

-- Staff (and ACCOUNTANT), or the student themselves. Read rules only.
create or replace function public.can_see_student(target uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.can_read_all() or (target is not null and target = public.my_student_id())
$fn$;

-- Whether any money is recorded against a student: a payment row, or a
-- contract with a paid amount. Gates a consultant deleting an unassigned
-- student, so a paid-up record cannot vanish from the reports that way.
create or replace function public.student_has_payments(target uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select exists (select 1 from public.payments where student_id = target)
      or exists (select 1 from public.contracts where student_id = target and coalesce(paid_amount, 0) > 0)
$fn$;

revoke execute on function
  public.admin_mfa_enforced(), public.auth_role(), public.is_staff(),
  public.is_manager(), public.is_admin(), public.can_read_all(),
  public.is_accountant(), public.my_consultant_id(),
  public.my_student_id(), public.can_see_student(uuid),
  public.student_has_payments(uuid)
from public, anon;
grant execute on function
  public.admin_mfa_enforced(), public.auth_role(), public.is_staff(),
  public.is_manager(), public.is_admin(), public.can_read_all(),
  public.is_accountant(), public.my_consultant_id(),
  public.my_student_id(), public.can_see_student(uuid),
  public.student_has_payments(uuid)
to authenticated;

-- RLS on for every table (schema.sql does this too; repeated so this file
-- stands on its own).
do $$
declare t text;
begin
  foreach t in array array[
    'users','leads','consultants','students','contracts','payments',
    'consulting_progress','documents','follow_ups','notifications',
    'activity_logs','universities','tariffs','tariff_packages','sales_scripts',
    'university_flashcards','quiz_questions','quiz_progress','kanban_columns',
    'tariff_requests','groups','expenses','support_requests','announcement_dismissals'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. USERS (profiles)
-- ---------------------------------------------------------------------
create policy users_select on public.users
  for select to authenticated
  using (id = (select auth.uid()) or public.can_read_all());

-- Column grants (section 12) keep `role`, `id` and `created_at` out of reach
-- of both of these.
create policy users_update_self on public.users
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy users_update_admin on public.users
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- No INSERT or DELETE policy: accounts are made and removed by Edge Functions.

-- ---------------------------------------------------------------------
-- 4. LEADS
-- ---------------------------------------------------------------------
create policy leads_staff_select on public.leads
  for select to authenticated using (public.can_read_all());
create policy leads_staff_insert on public.leads
  for insert to authenticated with check (public.is_staff());
create policy leads_staff_update on public.leads
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy leads_staff_delete on public.leads
  for delete to authenticated using (public.is_staff());

-- The public consultation form. Insert only, never select. Pinning status,
-- the owner and an empty call log stops anon planting a lead that claims to be
-- further down the pipeline, assigned to someone, or already called.
create policy leads_anon_insert on public.leads
  for insert to anon
  with check (status = 'Yangi Murojaat' and responsible_id is null and call_attempts = '[]'::jsonb);

-- "Talabaga Aylantirildi" is reached only by converting a lead whose contract
-- is signed ("Shartnoma Tuzildi"); the conversion creates the student, the
-- contract and the login. Setting the status by hand used to leave a lead
-- marked converted with none of the three.
create or replace function public.leads_guard_converted_status()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if new.status = 'Talabaga Aylantirildi'
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and (tg_op = 'INSERT' or old.status is distinct from 'Shartnoma Tuzildi') then
    raise exception 'Lid faqat "Shartnoma Tuzildi" bosqichidan talabaga aylantiriladi'
      using errcode = '23514';
  end if;
  return new;
end
$fn$;

-- Trigger-only; not callable through /rest/v1/rpc.
revoke execute on function public.leads_guard_converted_status() from public, anon, authenticated;

drop trigger if exists leads_guard_converted_status on public.leads;
create trigger leads_guard_converted_status
  before insert or update of status on public.leads
  for each row execute function public.leads_guard_converted_status();

-- ---------------------------------------------------------------------
-- 5. STUDENTS
-- ---------------------------------------------------------------------
create policy students_select on public.students
  for select to authenticated
  using (public.can_read_all() or user_id = (select auth.uid()));

create policy students_staff_insert on public.students
  for insert to authenticated with check (public.is_staff());

-- A student may update their own row; students_guard_self_update() below
-- limits that to avatar_url, so they cannot touch payment_status etc.
create policy students_update on public.students
  for update to authenticated
  using (public.is_staff() or user_id = (select auth.uid()))
  with check (public.is_staff() or user_id = (select auth.uid()));

-- A consultant may delete their own students, and also unassigned ones
-- (added by someone with no consultants row) as long as nothing was paid -
-- otherwise those records could be removed by managers only.
create policy students_delete on public.students
  for delete to authenticated
  using (
    public.is_manager()
    or (
      public.auth_role() = 'CONSULTANT'
      and consultant_id is not null
      and consultant_id = public.my_consultant_id()
    )
    or (
      public.auth_role() = 'CONSULTANT'
      and consultant_id is null
      and not public.student_has_payments(id)
    )
  );

create or replace function public.students_guard_self_update()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  -- Staff, and server-side callers with no end-user JWT (service_role, SQL
  -- editor), are not restricted here; RLS has already decided they may write.
  if (select auth.uid()) is null or public.is_staff() then
    return new;
  end if;
  if (to_jsonb(new) - 'avatar_url' - 'updated_at')
       is distinct from (to_jsonb(old) - 'avatar_url' - 'updated_at') then
    raise exception 'Talaba faqat profil rasmini o‘zgartira oladi'
      using errcode = '42501';
  end if;
  return new;
end
$fn$;

-- Trigger-only; not callable through /rest/v1/rpc.
revoke execute on function public.students_guard_self_update() from public, anon, authenticated;

drop trigger if exists students_guard_self_update on public.students;
create trigger students_guard_self_update
  before update on public.students
  for each row execute function public.students_guard_self_update();

-- ---------------------------------------------------------------------
-- 6. CONTRACTS & PAYMENTS
-- ---------------------------------------------------------------------
create policy contracts_select on public.contracts
  for select to authenticated using (public.can_see_student(student_id));
create policy contracts_staff_insert on public.contracts
  for insert to authenticated with check (public.is_staff());
create policy contracts_staff_update on public.contracts
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy contracts_staff_delete on public.contracts
  for delete to authenticated using (public.is_staff());

create policy payments_select on public.payments
  for select to authenticated using (public.can_see_student(student_id));
create policy payments_staff_insert on public.payments
  for insert to authenticated with check (public.is_staff());
create policy payments_staff_update on public.payments
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy payments_staff_delete on public.payments
  for delete to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------
-- 7. ROADMAP & DOCUMENTS
-- ---------------------------------------------------------------------
create policy progress_select on public.consulting_progress
  for select to authenticated using (public.can_see_student(student_id));
create policy progress_staff_write on public.consulting_progress
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy documents_select on public.documents
  for select to authenticated using (public.can_see_student(student_id));

-- A student may upload their own paperwork but never mark it Verified, and
-- may not overwrite a document staff have already verified.
create policy documents_insert on public.documents
  for insert to authenticated
  with check (
    public.is_staff()
    or (student_id = public.my_student_id() and status in ('Required', 'Uploaded'))
  );
create policy documents_update on public.documents
  for update to authenticated
  using (
    public.is_staff()
    or (student_id = public.my_student_id() and status <> 'Verified')
  )
  with check (
    public.is_staff()
    or (student_id = public.my_student_id() and status in ('Required', 'Uploaded'))
  );
create policy documents_staff_delete on public.documents
  for delete to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------
-- 8. FOLLOW-UPS, NOTIFICATIONS, ACTIVITY LOGS
-- ---------------------------------------------------------------------
create policy followups_staff_all on public.follow_ups
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
-- ACCOUNTANT reads follow-ups; the rule above stays the only write path.
create policy followups_select on public.follow_ups
  for select to authenticated using (public.can_read_all());

-- A notification carrying a student_id is for that student only; otherwise it
-- goes to its target role (or everyone for 'ALL').
create policy notifications_select on public.notifications
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (student_id is not null and student_id = public.my_student_id())
    or (student_id is null and target_role = 'ALL')
    or (target_role = public.auth_role() and (student_id is null or public.is_staff()))
  );

-- Staff may notify anyone. A student may only notify staff roles (the tariff
-- request flow) or themselves.
create policy notifications_insert on public.notifications
  for insert to authenticated
  with check (
    public.is_staff()
    or (
      public.auth_role() = 'STUDENT'
      and (
        target_role in ('CONSULTANT','CALL_CENTER','DIRECTOR','ADMIN')
        or student_id = public.my_student_id()
      )
    )
  );

-- Marking read. Same visibility as select.
create policy notifications_update on public.notifications
  for update to authenticated
  using (
    user_id = (select auth.uid())
    or (student_id is not null and student_id = public.my_student_id())
    or (student_id is null and target_role = 'ALL')
    or (target_role = public.auth_role() and (student_id is null or public.is_staff()))
  );

-- Append-only audit trail. The actor is stamped from the JWT, not trusted from
-- the request; ADMIN, DIRECTOR and ACCOUNTANT read; nobody updates or deletes.
alter table public.activity_logs alter column user_id set default auth.uid();

create policy logs_insert_own on public.activity_logs
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy logs_select_admin on public.activity_logs
  for select to authenticated using (public.is_manager() or public.is_accountant());

-- ---------------------------------------------------------------------
-- 9. REFERENCE DATA - everyone signed in reads, staff write.
--    Except sales_scripts, which only staff read (below the loop).
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'tariffs','tariff_packages','universities','university_flashcards',
    'sales_scripts','quiz_questions','kanban_columns','consultants'
  ] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.auth_role() is not null)',
      t || '_select', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())',
      t || '_staff_write', t);
  end loop;
end $$;

-- Sales scripts are the staff's objection-handling playbook, not reference
-- data for students. The /sales-scripts page was already staff-only, but the loop above
-- let every signed-in role read the table, so each student's browser
-- downloaded all of them on load.
drop policy if exists sales_scripts_select on public.sales_scripts;
create policy sales_scripts_select on public.sales_scripts
  for select to authenticated using (public.can_read_all());

-- Consultants rows are staff records; only managers create or remove them.
drop policy if exists consultants_staff_write on public.consultants;
create policy consultants_manager_write on public.consultants
  for all to authenticated using (public.is_manager()) with check (public.is_manager());

-- ---------------------------------------------------------------------
-- 10. TARIFF REQUESTS, GROUPS, EXPENSES, QUIZ PROGRESS
-- ---------------------------------------------------------------------
-- tariff_requests.student_id is TEXT, hence the casts.
create policy tariff_requests_select on public.tariff_requests
  for select to authenticated
  using (public.can_read_all() or student_id = public.my_student_id()::text);
create policy tariff_requests_insert on public.tariff_requests
  for insert to authenticated
  with check (
    public.is_staff()
    or (student_id = public.my_student_id()::text and status = 'PENDING')
  );
-- Approving or rejecting is a staff decision.
create policy tariff_requests_staff_update on public.tariff_requests
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy tariff_requests_manager_delete on public.tariff_requests
  for delete to authenticated using (public.is_manager());

-- Any staff member may create, edit and archive a group. An archived group can
-- only be changed (restored) by a manager, and only managers delete. GroupsPage
-- hides those actions from CONSULTANT/CALL_CENTER; this enforces it.
create policy groups_staff_select on public.groups
  for select to authenticated using (public.can_read_all());
create policy groups_staff_insert on public.groups
  for insert to authenticated with check (public.is_staff());
create policy groups_staff_update on public.groups
  for update to authenticated
  using (public.is_manager() or (public.is_staff() and status is distinct from 'Arxivlangan'))
  with check (public.is_staff());
create policy groups_manager_delete on public.groups
  for delete to authenticated using (public.is_manager());

-- Any staff member may record and correct an expense; only managers
-- (DIRECTOR, ADMIN) may delete one.
create policy expenses_staff_select on public.expenses
  for select to authenticated using (public.can_read_all());
create policy expenses_staff_insert on public.expenses
  for insert to authenticated with check (public.is_staff());
create policy expenses_staff_update on public.expenses
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy expenses_manager_delete on public.expenses
  for delete to authenticated using (public.is_manager());

create policy quiz_progress_own_rows on public.quiz_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 11. STORAGE - passport scans, bank statements, avatars
--
-- Paths are "<student_id>/<file>" (documents, student avatars) or
-- "<user_id>/<file>" (staff avatars). The first segment is compared as text so
-- a malformed path fails the check instead of raising a cast error.
-- ---------------------------------------------------------------------
update storage.buckets
   set public = false,
       file_size_limit = 10485760,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
 where id = 'documents';

update storage.buckets
   set public = false,
       file_size_limit = 2097152,
       allowed_mime_types = array['image/jpeg','image/png','image/webp']
 where id = 'avatars';

create policy documents_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (public.can_read_all() or (storage.foldername(name))[1] = public.my_student_id()::text)
  );
create policy documents_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (public.is_staff() or (storage.foldername(name))[1] = public.my_student_id()::text)
  );
create policy documents_storage_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (public.is_staff() or (storage.foldername(name))[1] = public.my_student_id()::text)
  );

create policy avatars_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and public.auth_role() is not null);
create policy avatars_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (
      public.is_staff()
      or (storage.foldername(name))[1] in ((select auth.uid())::text, public.my_student_id()::text)
    )
  );
create policy avatars_storage_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (
      public.is_staff()
      or (storage.foldername(name))[1] in ((select auth.uid())::text, public.my_student_id()::text)
    )
  );
-- Replacing a photo uploads it under a new name and deletes the old file
-- (updateUserAvatar). Only your own folder: unlike upload, staff have no
-- reason to delete someone else's picture.
create policy avatars_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] in ((select auth.uid())::text, public.my_student_id()::text)
  );

-- ---------------------------------------------------------------------
-- 11b. HELP DESK - ADMIN (and the read-only ACCOUNTANT) reads; only ADMIN
-- closes reports. Nobody inserts through the API: the help-desk Edge
-- Function writes each row with the sender taken from the JWT, then posts it
-- to Telegram.
-- ---------------------------------------------------------------------
create policy support_requests_admin_select on public.support_requests
  for select to authenticated using (public.is_admin() or public.is_accountant());
create policy support_requests_admin_update on public.support_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Screenshots attached to a report: anyone signed in uploads into their own
-- "<user_id>/" folder; only ADMIN reads them. No update or delete - a report's
-- picture is evidence, like the report itself.
update storage.buckets
   set public = false,
       file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','image/png','image/webp']
 where id = 'support';

create policy support_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'support'
    and public.auth_role() is not null
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy support_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'support' and (public.is_admin() or public.is_accountant()));

-- ---------------------------------------------------------------------
-- 11c. ANNOUNCEMENT CARDS - each user reads and records only their own
-- "closed" marks. No update or delete: a closed card stays closed.
-- ---------------------------------------------------------------------
create policy announcement_dismissals_own_select on public.announcement_dismissals
  for select to authenticated using (user_id = (select auth.uid()));
create policy announcement_dismissals_own_insert on public.announcement_dismissals
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 12. GRANTS
--
-- RLS filters rows; grants decide whether a role may reach the table at all.
-- TRUNCATE is revoked because RLS does not apply to it.
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant insert on public.leads to anon;

revoke truncate, references, trigger on all tables in schema public from authenticated;

-- Profiles: read, and update only non-privileged columns. No insert/delete.
revoke insert, update, delete on public.users from authenticated;
grant select on public.users to authenticated;
grant update (username, email, full_name, phone, avatar_url, specialization, updated_at)
  on public.users to authenticated;

-- Audit log: insert and read only.
revoke update, delete on public.activity_logs from authenticated;

-- Help desk: read, and mark resolved. No insert or delete (see 11b).
revoke insert, update, delete on public.support_requests from authenticated;
grant select on public.support_requests to authenticated;
grant update (status, resolved_at) on public.support_requests to authenticated;

-- Notifications: the only change a client makes to an existing row is marking
-- it read. With table-level UPDATE, anyone who could see a row could rewrite
-- its title, message and recipients - a student could edit a broadcast every
-- user sees. Revoked 2026-12-09.
revoke update on public.notifications from authenticated;
grant update (read) on public.notifications to authenticated;

-- Announcement cards: see and add your own marks only (see 11c).
revoke update, delete on public.announcement_dismissals from authenticated;
grant select, insert on public.announcement_dismissals to authenticated;

-- rls_auto_enable() is a dashboard-created event-trigger helper. It was
-- callable by anyone via /rest/v1/rpc/rls_auto_enable.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
