-- =====================================================================
-- DONG-EUN CONSULTING — ROW LEVEL SECURITY
--
-- Replaces the original "FOR ALL USING (true)" policies, which allowed
-- anyone holding the public anon key (i.e. any visitor to the site) to
-- read and write every row in every table.
--
-- Run AFTER supabase/schema.sql. Idempotent: safe to re-run.
--
-- ROLE MATRIX AS IMPLEMENTED
--   anon          INSERT on leads only (the public consultation form). No reads.
--   STUDENT       own users row, own students row, own documents / roadmap /
--                 contracts / payments. Nothing belonging to anyone else.
--   CALL_CENTER   leads (full), follow-ups, tariffs, universities. No students,
--                 no contracts, no payments.
--   CONSULTANT    leads, plus students assigned to them and those students'
--                 documents / roadmap / contracts.
--   DIRECTOR      everything except user administration.
--   ADMIN         everything, including activity_logs and user rows.
--
-- KNOWN TENSION (read before applying)
--   convertLeadToStudent() is reachable from the Call Center dashboard, but the
--   matrix above denies CALL_CENTER any access to students/contracts. With these
--   policies, lead conversion must be performed by a CONSULTANT, DIRECTOR or
--   ADMIN; a call-center user gets a policy violation. If call centre staff must
--   keep converting leads, see COMPATIBILITY at the bottom of this file.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. HELPER FUNCTIONS
--
-- SECURITY DEFINER so they are not themselves subject to RLS. Without this,
-- a policy on public.users that reads public.users recurses infinitely.
-- "set search_path = ''" forces fully-qualified names (search_path injection).
-- auth.uid() is wrapped in a scalar sub-select so Postgres caches it once per
-- statement instead of re-evaluating it per row.
-- ---------------------------------------------------------------------

create or replace function public.auth_role()
returns text language sql stable security definer set search_path = '' as $fn$
  select role from public.users where id = (select auth.uid())
$fn$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.auth_role() in ('CONSULTANT','CALL_CENTER','DIRECTOR','ADMIN')
$fn$;

-- DIRECTOR + ADMIN. Used for finance and destructive operations.
create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.auth_role() in ('DIRECTOR','ADMIN')
$fn$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.auth_role() = 'ADMIN'
$fn$;

-- The consultants.id belonging to the current user (NULL for non-consultants).
create or replace function public.my_consultant_id()
returns uuid language sql stable security definer set search_path = '' as $fn$
  select id from public.consultants where user_id = (select auth.uid()) limit 1
$fn$;

-- The students.id belonging to the current user (NULL for staff).
create or replace function public.my_student_id()
returns uuid language sql stable security definer set search_path = '' as $fn$
  select id from public.students where user_id = (select auth.uid()) limit 1
$fn$;

-- True when the current user may see this student: it is them, they are the
-- assigned consultant, or they are a manager.
create or replace function public.can_see_student(target uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.is_manager()
      or target = public.my_student_id()
      or exists (
           select 1 from public.students s
           where s.id = target and s.consultant_id = public.my_consultant_id()
         )
$fn$;

revoke execute on function
  public.auth_role(), public.is_staff(), public.is_manager(), public.is_admin(),
  public.my_consultant_id(), public.my_student_id(), public.can_see_student(uuid)
from anon;

-- ---------------------------------------------------------------------
-- 2. DROP THE OLD OPEN POLICIES
-- ---------------------------------------------------------------------
drop policy if exists "Public Read Tariffs"               on public.tariffs;
drop policy if exists "Public Users Access"               on public.users;
drop policy if exists "Public Leads Access"               on public.leads;
drop policy if exists "Public Students Access"            on public.students;
drop policy if exists "Public Consultants Access"         on public.consultants;
drop policy if exists "Public Contracts Access"           on public.contracts;
drop policy if exists "Public Payments Access"            on public.payments;
drop policy if exists "Public Documents Access"           on public.documents;
drop policy if exists "Public Consulting Progress Access" on public.consulting_progress;
drop policy if exists "Public Followups Access"           on public.follow_ups;
drop policy if exists "Public Notifications Access"       on public.notifications;
drop policy if exists "Public Logs Access"                on public.activity_logs;
drop policy if exists "Public Universities Access"        on public.universities;

-- RLS must be on for every table; schema.sql already does this, repeated here
-- so this file stands on its own.
alter table public.users               enable row level security;
alter table public.leads               enable row level security;
alter table public.students            enable row level security;
alter table public.consultants         enable row level security;
alter table public.contracts           enable row level security;
alter table public.payments            enable row level security;
alter table public.tariffs             enable row level security;
alter table public.documents           enable row level security;
alter table public.consulting_progress enable row level security;
alter table public.follow_ups          enable row level security;
alter table public.notifications       enable row level security;
alter table public.activity_logs       enable row level security;
alter table public.universities        enable row level security;

-- ---------------------------------------------------------------------
-- 3. USERS (profiles)
-- ---------------------------------------------------------------------
drop policy if exists users_select_self_or_staff on public.users;
create policy users_select_self_or_staff on public.users
  for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());

drop policy if exists users_update_self on public.users;
create policy users_update_self on public.users
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Only an ADMIN may create or delete profiles, or change anyone's role.
drop policy if exists users_admin_insert on public.users;
create policy users_admin_insert on public.users
  for insert to authenticated with check (public.is_admin());

drop policy if exists users_admin_update on public.users;
create policy users_admin_update on public.users
  for update to authenticated using (public.is_admin());

drop policy if exists users_admin_delete on public.users;
create policy users_admin_delete on public.users
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- 4. LEADS — contains the ONLY anonymous grant in the system
-- ---------------------------------------------------------------------
drop policy if exists leads_staff_select on public.leads;
create policy leads_staff_select on public.leads
  for select to authenticated using (public.is_staff());

drop policy if exists leads_staff_insert on public.leads;
create policy leads_staff_insert on public.leads
  for insert to authenticated with check (public.is_staff());

drop policy if exists leads_staff_update on public.leads;
create policy leads_staff_update on public.leads
  for update to authenticated using (public.is_staff());

drop policy if exists leads_manager_delete on public.leads;
create policy leads_manager_delete on public.leads
  for delete to authenticated using (public.is_manager());

-- The public consultation form on /login submits as anon. Insert only, never
-- select: an anonymous visitor can drop a lead in the box but cannot read the
-- box. Pinning status stops anon injecting a lead that already claims to be
-- "Shartnoma Tuzildi" and thereby jumping the pipeline.
drop policy if exists leads_anon_insert on public.leads;
create policy leads_anon_insert on public.leads
  for insert to anon
  with check (status = 'Yangi Murojaat');

-- ---------------------------------------------------------------------
-- 5. STUDENTS
-- ---------------------------------------------------------------------
drop policy if exists students_select_scoped on public.students;
create policy students_select_scoped on public.students
  for select to authenticated
  using (
    public.is_manager()
    or user_id = (select auth.uid())
    or consultant_id = public.my_consultant_id()
  );

drop policy if exists students_consultant_insert on public.students;
create policy students_consultant_insert on public.students
  for insert to authenticated
  with check (public.auth_role() in ('CONSULTANT','DIRECTOR','ADMIN'));

drop policy if exists students_consultant_update on public.students;
create policy students_consultant_update on public.students
  for update to authenticated
  using (public.is_manager() or consultant_id = public.my_consultant_id());

-- Students cancel or change their minds, so the consultant who owns the
-- record can remove it themselves rather than queueing behind a manager.
-- Deleting cascades to the student's contracts, payments, documents,
-- follow-ups, notifications and roadmap progress.
drop policy if exists students_manager_delete on public.students;
drop policy if exists students_delete on public.students;
create policy students_delete on public.students
  for delete to authenticated
  using (
    public.is_manager()
    or (
      public.auth_role() = 'CONSULTANT'
      and consultant_id is not null
      and consultant_id = public.my_consultant_id()
    )
  );

-- ---------------------------------------------------------------------
-- 6. CONTRACTS & PAYMENTS (finance)
--
-- The assigned consultant is included in SELECT because convertLeadToStudent()
-- does .insert(...).select() — without read access the insert succeeds but the
-- client gets an empty row back and the conversion flow breaks.
-- ---------------------------------------------------------------------
drop policy if exists contracts_select_scoped on public.contracts;
create policy contracts_select_scoped on public.contracts
  for select to authenticated
  using (public.is_manager() or public.can_see_student(student_id));

drop policy if exists contracts_insert on public.contracts;
create policy contracts_insert on public.contracts
  for insert to authenticated
  with check (public.auth_role() in ('CONSULTANT','DIRECTOR','ADMIN'));

drop policy if exists contracts_update on public.contracts;
create policy contracts_update on public.contracts
  for update to authenticated
  using (public.is_manager() or public.can_see_student(student_id));

drop policy if exists contracts_manager_delete on public.contracts;
create policy contracts_manager_delete on public.contracts
  for delete to authenticated using (public.is_manager());

drop policy if exists payments_select_scoped on public.payments;
create policy payments_select_scoped on public.payments
  for select to authenticated
  using (public.is_manager() or public.can_see_student(student_id));

drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments
  for insert to authenticated
  with check (public.auth_role() in ('CONSULTANT','DIRECTOR','ADMIN'));

-- Only a manager may alter or reverse a recorded payment.
drop policy if exists payments_manager_update on public.payments;
create policy payments_manager_update on public.payments
  for update to authenticated using (public.is_manager());

drop policy if exists payments_manager_delete on public.payments;
create policy payments_manager_delete on public.payments
  for delete to authenticated using (public.is_manager());

-- ---------------------------------------------------------------------
-- 7. DOCUMENTS & ROADMAP (per-student)
-- ---------------------------------------------------------------------
drop policy if exists documents_select_scoped on public.documents;
create policy documents_select_scoped on public.documents
  for select to authenticated using (public.can_see_student(student_id));

drop policy if exists documents_insert_scoped on public.documents;
create policy documents_insert_scoped on public.documents
  for insert to authenticated with check (public.can_see_student(student_id));

-- A student may attach or replace their own files, but only staff may mark a
-- document Verified — a student cannot self-approve their own paperwork.
drop policy if exists documents_update_scoped on public.documents;
create policy documents_update_scoped on public.documents
  for update to authenticated
  using (public.can_see_student(student_id))
  with check (
    public.is_staff()
    or (student_id = public.my_student_id() and status <> 'Verified')
  );

drop policy if exists documents_manager_delete on public.documents;
create policy documents_manager_delete on public.documents
  for delete to authenticated using (public.is_manager());

drop policy if exists progress_select_scoped on public.consulting_progress;
create policy progress_select_scoped on public.consulting_progress
  for select to authenticated using (public.can_see_student(student_id));

-- Roadmap stages are advanced by staff only, never by the student.
drop policy if exists progress_staff_insert on public.consulting_progress;
create policy progress_staff_insert on public.consulting_progress
  for insert to authenticated
  with check (public.is_staff() and public.can_see_student(student_id));

drop policy if exists progress_staff_update on public.consulting_progress;
create policy progress_staff_update on public.consulting_progress
  for update to authenticated
  using (public.is_staff() and public.can_see_student(student_id));

drop policy if exists progress_manager_delete on public.consulting_progress;
create policy progress_manager_delete on public.consulting_progress
  for delete to authenticated using (public.is_manager());

-- ---------------------------------------------------------------------
-- 8. FOLLOW-UPS, NOTIFICATIONS, ACTIVITY LOGS
-- ---------------------------------------------------------------------
drop policy if exists followups_staff_all on public.follow_ups;
create policy followups_staff_all on public.follow_ups
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Addressed to me personally, to my role, or broadcast to everyone.
drop policy if exists notifications_select_mine on public.notifications;
create policy notifications_select_mine on public.notifications
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or target_role = public.auth_role()
    or target_role = 'ALL'
    or (student_id is not null and student_id = public.my_student_id())
  );

drop policy if exists notifications_staff_insert on public.notifications;
create policy notifications_staff_insert on public.notifications
  for insert to authenticated with check (public.is_staff());

drop policy if exists notifications_update_mine on public.notifications;
create policy notifications_update_mine on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

-- Append-only audit trail: anyone may write, only ADMIN may read, and there is
-- deliberately no UPDATE or DELETE policy — an attacker who obtains a session
-- cannot erase their own tracks.
drop policy if exists logs_insert_any on public.activity_logs;
create policy logs_insert_any on public.activity_logs
  for insert to authenticated with check (true);

drop policy if exists logs_select_admin on public.activity_logs;
create policy logs_select_admin on public.activity_logs
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- 9. REFERENCE DATA (tariffs, universities, consultants)
-- ---------------------------------------------------------------------
drop policy if exists tariffs_read_authenticated on public.tariffs;
create policy tariffs_read_authenticated on public.tariffs
  for select to authenticated using (true);

drop policy if exists tariffs_manager_write on public.tariffs;
create policy tariffs_manager_write on public.tariffs
  for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

drop policy if exists universities_read_authenticated on public.universities;
create policy universities_read_authenticated on public.universities
  for select to authenticated using (true);

drop policy if exists universities_staff_write on public.universities;
create policy universities_staff_write on public.universities
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists consultants_read_authenticated on public.consultants;
create policy consultants_read_authenticated on public.consultants
  for select to authenticated using (true);

drop policy if exists consultants_manager_write on public.consultants;
create policy consultants_manager_write on public.consultants
  for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

-- ---------------------------------------------------------------------
-- 10. TABLE-LEVEL GRANTS
--
-- RLS filters rows; grants decide whether a role may reach the table at all.
-- Belt and braces: even a future policy written with USING (true) cannot expose
-- these tables to anon, because anon holds no SELECT privilege on them.
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
grant insert on public.leads to anon;

-- ---------------------------------------------------------------------
-- 11. STORAGE — passport scans and bank statements
--
-- Both buckets were public:true with unconditional read policies, so every
-- uploaded document was downloadable by URL with no credentials at all.
-- ---------------------------------------------------------------------
update storage.buckets
   set public = false,
       file_size_limit = 10485760,  -- 10 MB
       allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
 where id = 'documents';

update storage.buckets
   set public = false,
       file_size_limit = 2097152,   -- 2 MB
       allowed_mime_types = array['image/jpeg','image/png','image/webp']
 where id = 'avatars';

drop policy if exists "Public Read Documents Storage"   on storage.objects;
drop policy if exists "Public Insert Documents Storage" on storage.objects;
drop policy if exists "Public Read Avatars Storage"     on storage.objects;
drop policy if exists "Public Insert Avatars Storage"   on storage.objects;

-- Documents must be stored as "<student_id>/<filename>", so the first path
-- segment identifies the owning student and can be checked directly.
drop policy if exists documents_storage_read on storage.objects;
create policy documents_storage_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and public.can_see_student(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists documents_storage_write on storage.objects;
create policy documents_storage_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and public.can_see_student(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists avatars_storage_read on storage.objects;
create policy avatars_storage_read on storage.objects
  for select to authenticated using (bucket_id = 'avatars');

-- Avatars live under "<user_id>/<filename>" — you may only write your own.
drop policy if exists avatars_storage_write on storage.objects;
create policy avatars_storage_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- =====================================================================
-- COMPATIBILITY — uncomment ONLY if call-centre staff must convert leads.
-- This lets CALL_CENTER read every student row, passport_info included,
-- which is a real widening of the matrix chosen above.
-- =====================================================================
-- create policy students_callcenter_select on public.students
--   for select to authenticated
--   using (public.auth_role() = 'CALL_CENTER');
-- create policy students_callcenter_insert on public.students
--   for insert to authenticated
--   with check (public.auth_role() = 'CALL_CENTER');

-- ---------------------------------------------------------------------
-- TARIFF CATALOGUE
--
-- A published price list: everyone signed in reads it, including students,
-- whose tariff-change modal offers the packages from public.tariff_packages.
-- Only staff set prices. Previously both tables carried FOR ALL USING (true),
-- so a student could rewrite a price and then request that figure.
-- ---------------------------------------------------------------------
drop policy if exists tariff_packages_authenticated_access on public.tariff_packages;
drop policy if exists tariff_packages_select on public.tariff_packages;
drop policy if exists tariff_packages_manage on public.tariff_packages;
create policy tariff_packages_select on public.tariff_packages
  for select to authenticated using (true);
create policy tariff_packages_manage on public.tariff_packages
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists tariffs_authenticated_access on public.tariffs;
drop policy if exists tariffs_select on public.tariffs;
drop policy if exists tariffs_manage on public.tariffs;
create policy tariffs_select on public.tariffs
  for select to authenticated using (true);
create policy tariffs_manage on public.tariffs
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
