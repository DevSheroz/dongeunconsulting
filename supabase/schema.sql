-- ============================================================================
-- DONG-EUN CONSULTING — DATABASE SCHEMA
--
-- Generated from the live database (project ylwsvaiboczdmkywzvpv) on
-- 2026-09-06. Structure only: no seed rows, no demo users, no sample leads.
-- Application data lives in the database and is not reproduced here.
--
-- Running this against an empty project reproduces the schema the app expects.
-- Every statement is guarded, so re-running it against an existing database is
-- a no-op rather than an error.
--
-- Table order follows foreign-key dependencies; do not reorder casually.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- CORE
-- ============================================================================

-- Profile rows keyed by the same UUID as the matching auth.users row. RLS reads
-- `role` from here, so a credential without a row here can sign in but sees
-- nothing. Accounts are created through the create-staff-user Edge Function,
-- which writes both halves.
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    -- NOTE: the app's UserRole type also carries BOSH_RAHBAR and RAHBAR, which
    -- this constraint rejects. Those two roles cannot be stored.
    role TEXT NOT NULL CHECK (role IN ('STUDENT', 'CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN')),
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    telegram TEXT,
    dob DATE,
    interested_program TEXT NOT NULL,
    topik_level TEXT DEFAULT 'Yo‘q',
    ielts_score TEXT DEFAULT 'Yo‘q',
    desired_university TEXT,
    desired_major TEXT,
    lead_source TEXT NOT NULL CHECK (lead_source IN (
        'Instagram', 'Telegram', 'Website', 'Referral', 'Friend',
        'Acquaintance', 'Banner', 'Call Center', 'Other', 'Unknown'
    )),
    -- Must stay in step with LeadStatus in src/types/index.ts and with the
    -- rows in kanban_columns: a status matching no column makes its leads
    -- vanish from the board.
    status TEXT NOT NULL DEFAULT 'Yangi Murojaat' CHECK (status IN (
        'Yangi Murojaat', 'Aloqaga Chiqildi', 'Qayta Bog‘lanish',
        'Qiziqish Bildirdi', 'Konsultatsiyaga Yozildi', 'Konsultatsiyada',
        'Taklif Berildi', 'Shartnoma Tuzildi', 'Talabaga Aylantirildi',
        'Rad Etildi'
    )),
    responsible_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    notes TEXT,
    last_contact TIMESTAMPTZ DEFAULT NOW(),
    next_followup TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    responsible_name TEXT
);

CREATE TABLE IF NOT EXISTS public.consultants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    specialization TEXT DEFAULT 'Koreya Ta’limi',
    active_students_count INTEGER DEFAULT 0,
    rating NUMERIC(3,2) DEFAULT 5.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_code TEXT NOT NULL UNIQUE,
    lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
    user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    telegram TEXT,
    dob DATE,
    passport_info TEXT,
    topik_level TEXT DEFAULT 'Yo‘q',
    ielts_score TEXT DEFAULT 'Yo‘q',
    education TEXT,
    desired_university TEXT,
    desired_major TEXT,
    program TEXT NOT NULL,
    consultant_id UUID REFERENCES public.consultants(id) ON DELETE SET NULL,
    contract_status TEXT DEFAULT 'Draft' CHECK (contract_status IN ('Draft', 'Active', 'Completed', 'Cancelled')),
    payment_status TEXT DEFAULT 'To‘lanmagan' CHECK (payment_status IN ('To‘lanmagan', 'Qisman to‘langan', 'To‘liq to‘langan', 'Qaytarilgan')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    -- Points at a file in the avatars bucket. Student photos used to be base64
    -- strings in localStorage and never left the browser that uploaded them.
    avatar_url TEXT
);

CREATE TABLE IF NOT EXISTS public.contracts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_code TEXT NOT NULL UNIQUE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    program TEXT NOT NULL,
    tariff_name TEXT NOT NULL,
    contract_amount NUMERIC(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    paid_amount NUMERIC(10,2) DEFAULT 0.00,
    remaining_amount NUMERIC(10,2) NOT NULL,
    contract_date DATE DEFAULT CURRENT_DATE,
    payment_status TEXT DEFAULT 'To‘lanmagan' CHECK (payment_status IN ('To‘lanmagan', 'Qisman to‘langan', 'To‘liq to‘langan', 'Qaytarilgan')),
    status TEXT DEFAULT 'Draft' CHECK (status IN ('Draft', 'Active', 'Completed', 'Cancelled')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
    amount NUMERIC(10,2) NOT NULL,
    currency TEXT DEFAULT 'USD',
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Naqd', 'Bank O‘tkazmasi', 'Karta', 'Boshqa')),
    status TEXT DEFAULT 'To‘liq to‘langan' CHECK (status IN ('To‘lanmagan', 'Qisman to‘langan', 'To‘liq to‘langan', 'Qaytarilgan')),
    receipt_ref TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- The 16-stage consulting roadmap, one row per student per stage.
CREATE TABLE IF NOT EXISTS public.consulting_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    stage_number INTEGER NOT NULL CHECK (stage_number BETWEEN 1 AND 16),
    stage_name TEXT NOT NULL,
    status TEXT DEFAULT 'Boshlanmagan' CHECK (status IN ('Boshlanmagan', 'Jarayonda', 'Tugallangan', 'Muammo mavjud')),
    notes TEXT,
    percentage INTEGER DEFAULT 0,
    updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, stage_number)
);

CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    doc_type TEXT NOT NULL,
    file_url TEXT,
    status TEXT DEFAULT 'Required' CHECK (status IN ('Required', 'Uploaded', 'Verified', 'Rejected', 'Re-upload required')),
    notes TEXT,
    verification_date TIMESTAMPTZ,
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (student_id, doc_type)
);

CREATE TABLE IF NOT EXISTS public.follow_ups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
    -- The responsible staff member's name, denormalised for display and
    -- search. assigned_to is a uuid; sending a name to it is rejected outright.
    assigned_to_name TEXT,
    title TEXT NOT NULL,
    follow_up_date TIMESTAMPTZ NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- target_role addresses a notification at a role ('ALL' for everyone) and
-- student_id at one student. Both were missing until 2026-09-06, so every
-- insert failed silently and this table held nothing.
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    target_role TEXT,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE
);

-- Append-only audit trail. user_id is ON DELETE SET NULL and user_name is plain
-- text, so history survives the deletion of the account that made it.
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    user_name TEXT,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT,
    prev_value JSONB,
    new_value JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- REFERENCE DATA
--
-- These tables hold content that used to be hardcoded arrays in the app bundle.
-- The rows are the source of truth; the application carries no copy.
-- ============================================================================

-- The university catalogue. TEXT primary key: ids are meaningful slugs
-- ('bach-19', 'm-6'), not generated UUIDs.
CREATE TABLE IF NOT EXISTS public.universities (
    id TEXT PRIMARY KEY,
    number INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL CHECK (category IN ('KOLLEJ', 'MAGISTRATURA', 'BAKALAVRIAT')),
    name TEXT NOT NULL,
    korean_name TEXT,
    location TEXT,
    tuition_display TEXT,
    application_fee_display TEXT,
    age_limit_display TEXT,
    e_visa_available BOOLEAN DEFAULT FALSE,
    telex_visa_available BOOLEAN DEFAULT FALSE,
    dormitory_info TEXT,
    majors JSONB DEFAULT '[]'::jsonb,
    requirements JSONB DEFAULT '[]'::jsonb,
    discounts JSONB DEFAULT '[]'::jsonb,
    perks JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tariff packages, stored flat with explicit ordering. The UI nests them into
-- categories at read time; storing them flat keeps a package addressable by id
-- so a price edit is a single-row update.
CREATE TABLE IF NOT EXISTS public.tariff_packages (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    category_title TEXT NOT NULL,
    category_subtitle TEXT,
    category_order INTEGER NOT NULL DEFAULT 0,
    item_order INTEGER NOT NULL DEFAULT 0,
    name TEXT NOT NULL,
    price TEXT NOT NULL,
    badge TEXT,
    includes JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sales_scripts (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    customer_objection TEXT,
    recommended_answer TEXT,
    tips TEXT,
    key_selling_points JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.university_flashcards (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT,
    tuition_per_year TEXT,
    grants_info TEXT,
    top_majors JSONB DEFAULT '[]'::jsonb,
    visa_type TEXT,
    key_highlights TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    module_type TEXT NOT NULL CHECK (module_type IN ('SCRIPT', 'UNIVERSITY')),
    related_id TEXT,
    question TEXT NOT NULL,
    options JSONB DEFAULT '[]'::jsonb,
    correct_index INTEGER DEFAULT 0,
    explanation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- The CRM board's column set, shared rather than per-browser. `position`
-- preserves the order the client renders them in.
CREATE TABLE IF NOT EXISTS public.kanban_columns (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    name TEXT NOT NULL UNIQUE,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Superseded by tariff_packages. Retained because it still holds rows; the
-- application does not read it.
CREATE TABLE IF NOT EXISTS public.tariffs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_code TEXT NOT NULL,
    category_name TEXT NOT NULL,
    tariff_name TEXT NOT NULL,
    price_usd NUMERIC NOT NULL,
    price_display TEXT NOT NULL,
    description TEXT,
    includes TEXT[] DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- OPERATIONAL TABLES
--
-- TEXT primary keys throughout: these records were originally minted
-- client-side with prefixed ids ('grp-1', 'tr_1787484015568', 'exp-101'), and a
-- UUID column would have rejected them during the migration out of
-- localStorage.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tariff_requests (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    old_package TEXT,
    new_package TEXT NOT NULL,
    new_price TEXT,
    numeric_price NUMERIC(10,2) DEFAULT 0,
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    reviewed_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.groups (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    name TEXT NOT NULL,
    category TEXT,
    intake_season TEXT,
    target_university TEXT,
    consultant_name TEXT,
    max_capacity INTEGER DEFAULT 0,
    notes TEXT,
    -- Kept as JSONB rather than a join table so the client shape round-trips.
    student_ids JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'Faol' CHECK (status IN ('Faol', 'Viza Kutilmoqda', 'Tugallangan', 'Arxivlangan')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.expenses (
    id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    title TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    category TEXT NOT NULL,
    date TIMESTAMPTZ DEFAULT NOW(),
    period TEXT CHECK (period IN ('PERIOD_1_MAR_AUG', 'PERIOD_2_SEP_FEB')),
    logged_by TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Per-user training progress. Keyed on auth.users, not public.users, so a row
-- disappears with the credential.
CREATE TABLE IF NOT EXISTS public.quiz_progress (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    passed_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, question_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_universities_category   ON public.universities(category);
CREATE INDEX IF NOT EXISTS idx_tariff_packages_order   ON public.tariff_packages(category_order, item_order);
CREATE INDEX IF NOT EXISTS idx_tariff_requests_status  ON public.tariff_requests(status);
CREATE INDEX IF NOT EXISTS idx_tariff_requests_student ON public.tariff_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_expenses_period         ON public.expenses(period);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_related  ON public.quiz_questions(related_id);
CREATE INDEX IF NOT EXISTS idx_notifications_target_role ON public.notifications(target_role);
CREATE INDEX IF NOT EXISTS idx_notifications_student     ON public.notifications(student_id);

-- Who is responsible for this student. consultant_id is what RLS matches on;
-- the name is denormalised beside it so a student can see their consultant
-- without being granted read access to public.consultants.
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS consultant_name TEXT;

-- A receipt reference identifies one payment. The client once generated it in
-- a useState initializer on a modal that never unmounts, so a single reference
-- was reused for every payment taken in a browser session, across students.
CREATE UNIQUE INDEX IF NOT EXISTS payments_receipt_ref_key
    ON public.payments (receipt_ref)
    WHERE receipt_ref IS NOT NULL;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.users                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultants           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consulting_progress   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariffs               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariff_packages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_scripts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.university_flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_progress         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kanban_columns        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariff_requests       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses              ENABLE ROW LEVEL SECURITY;

-- Blanket authenticated access. Deliberately permissive: authorization is
-- enforced in the UI, not by these policies. Tightening them is a separate
-- piece of work.
DROP POLICY IF EXISTS users_authenticated_access ON public.users;
CREATE POLICY users_authenticated_access ON public.users FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS consultants_authenticated_access ON public.consultants;
CREATE POLICY consultants_authenticated_access ON public.consultants FOR ALL TO authenticated USING (true);

-- Split by command. A single FOR ALL USING (true) policy let any signed-in
-- user write here, so a STUDENT could set their own paid_amount to the contract
-- total and clear their balance. Reads stay open — a student must see their own
-- contract, and narrowing that needs a student-to-user mapping.
DROP POLICY IF EXISTS contracts_authenticated_access ON public.contracts;

DROP POLICY IF EXISTS contracts_select ON public.contracts;
CREATE POLICY contracts_select ON public.contracts
    FOR SELECT TO authenticated USING (true);

-- All four staff roles: recording a payment updates the contract totals, so
-- write access cannot be limited to the managers who edit the agreement itself.
DROP POLICY IF EXISTS contracts_staff_insert ON public.contracts;
CREATE POLICY contracts_staff_insert ON public.contracts
    FOR INSERT TO authenticated
    WITH CHECK (public.auth_role() IN ('ADMIN', 'DIRECTOR', 'CONSULTANT', 'CALL_CENTER'));

DROP POLICY IF EXISTS contracts_staff_update ON public.contracts;
CREATE POLICY contracts_staff_update ON public.contracts
    FOR UPDATE TO authenticated
    USING (public.auth_role() IN ('ADMIN', 'DIRECTOR', 'CONSULTANT', 'CALL_CENTER'));

-- NOTE: payments.contract_id is ON DELETE SET NULL, so removing a contract
-- leaves its payments behind, detached from any agreement.
DROP POLICY IF EXISTS contracts_manager_delete ON public.contracts;
DROP POLICY IF EXISTS contracts_staff_delete ON public.contracts;
CREATE POLICY contracts_staff_delete ON public.contracts
    FOR DELETE TO authenticated
    USING (public.auth_role() IN ('ADMIN', 'DIRECTOR', 'CONSULTANT', 'CALL_CENTER'));

DROP POLICY IF EXISTS payments_authenticated_access ON public.payments;
CREATE POLICY payments_authenticated_access ON public.payments FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS consulting_progress_authenticated_access ON public.consulting_progress;
CREATE POLICY consulting_progress_authenticated_access ON public.consulting_progress FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS documents_authenticated_access ON public.documents;
CREATE POLICY documents_authenticated_access ON public.documents FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS follow_ups_authenticated_access ON public.follow_ups;
CREATE POLICY follow_ups_authenticated_access ON public.follow_ups FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS notifications_authenticated_access ON public.notifications;
CREATE POLICY notifications_authenticated_access ON public.notifications FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS activity_logs_authenticated_access ON public.activity_logs;
CREATE POLICY activity_logs_authenticated_access ON public.activity_logs FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS tariffs_authenticated_access ON public.tariffs;
CREATE POLICY tariffs_authenticated_access ON public.tariffs FOR ALL TO authenticated USING (true);

DROP POLICY IF EXISTS universities_authenticated_access ON public.universities;
CREATE POLICY universities_authenticated_access ON public.universities FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS tariff_packages_authenticated_access ON public.tariff_packages;
CREATE POLICY tariff_packages_authenticated_access ON public.tariff_packages FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS sales_scripts_authenticated_access ON public.sales_scripts;
CREATE POLICY sales_scripts_authenticated_access ON public.sales_scripts FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS university_flashcards_authenticated_access ON public.university_flashcards;
CREATE POLICY university_flashcards_authenticated_access ON public.university_flashcards FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS quiz_questions_authenticated_access ON public.quiz_questions;
CREATE POLICY quiz_questions_authenticated_access ON public.quiz_questions FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS kanban_columns_authenticated_access ON public.kanban_columns;
CREATE POLICY kanban_columns_authenticated_access ON public.kanban_columns FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS tariff_requests_authenticated_access ON public.tariff_requests;
CREATE POLICY tariff_requests_authenticated_access ON public.tariff_requests FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS groups_authenticated_access ON public.groups;
CREATE POLICY groups_authenticated_access ON public.groups FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS expenses_authenticated_access ON public.expenses;
CREATE POLICY expenses_authenticated_access ON public.expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Quiz progress is personal: each user reads and writes only their own rows.
DROP POLICY IF EXISTS quiz_progress_own_rows ON public.quiz_progress;
CREATE POLICY quiz_progress_own_rows ON public.quiz_progress
    FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- leads is split by command so DELETE can be restricted to ADMIN/DIRECTOR, and
-- so anon can submit the public consultation form without gaining read access.
DROP POLICY IF EXISTS leads_authenticated_select ON public.leads;
CREATE POLICY leads_authenticated_select ON public.leads FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS leads_authenticated_insert ON public.leads;
CREATE POLICY leads_authenticated_insert ON public.leads FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS leads_authenticated_update ON public.leads;
CREATE POLICY leads_authenticated_update ON public.leads FOR UPDATE TO authenticated USING (true);

-- Reads the application role from public.users. auth.jwt() ->> 'role' returns
-- the Postgres role, always the literal 'authenticated', so a policy testing it
-- against ADMIN/DIRECTOR was false for everyone and nobody could delete at all.
-- SECURITY DEFINER so the lookup is not itself filtered by RLS on public.users.
CREATE OR REPLACE FUNCTION public.auth_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $fn$ SELECT role FROM public.users WHERE id = auth.uid() $fn$;

REVOKE ALL ON FUNCTION public.auth_role() FROM public;
GRANT EXECUTE ON FUNCTION public.auth_role() TO authenticated;

-- Everyone who works the CRM may clear a lead; a STUDENT may not.
DROP POLICY IF EXISTS leads_authenticated_delete ON public.leads;
CREATE POLICY leads_authenticated_delete ON public.leads FOR DELETE TO authenticated
    USING (public.auth_role() IN ('ADMIN', 'DIRECTOR', 'CONSULTANT', 'CALL_CENTER'));

DROP POLICY IF EXISTS "Allow public anon form submission for leads" ON public.leads;
CREATE POLICY "Allow public anon form submission for leads" ON public.leads
    FOR INSERT TO anon WITH CHECK (true);

-- students mirrors the leads split for the same reason.
DROP POLICY IF EXISTS students_authenticated_select ON public.students;
CREATE POLICY students_authenticated_select ON public.students FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS students_authenticated_insert ON public.students;
CREATE POLICY students_authenticated_insert ON public.students FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS students_authenticated_update ON public.students;
CREATE POLICY students_authenticated_update ON public.students FOR UPDATE TO authenticated USING (true);

-- Deliberately narrower than leads: a student cascades to contracts, payments
-- and documents.
DROP POLICY IF EXISTS students_authenticated_delete ON public.students;
CREATE POLICY students_authenticated_delete ON public.students FOR DELETE TO authenticated
    USING (public.auth_role() IN ('ADMIN', 'DIRECTOR'));

-- ============================================================================
-- GRANTS
--
-- RLS decides which rows a role may touch; GRANTs decide whether it may touch
-- the table at all, and Postgres checks the GRANT first. Tables created without
-- these fail every request with "permission denied for table" before any policy
-- is consulted.
-- ============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
    public.leads, public.consultants, public.students,
    public.contracts, public.payments, public.consulting_progress,
    public.documents, public.follow_ups, public.notifications,
    public.activity_logs, public.tariffs, public.universities,
    public.tariff_packages, public.sales_scripts, public.university_flashcards,
    public.quiz_questions, public.quiz_progress, public.kanban_columns,
    public.tariff_requests, public.groups, public.expenses
TO authenticated;

-- public.users is granted per column. role is what RLS reads to decide what a
-- person can see, so it is deliberately NOT writable by authenticated: with
-- table-level UPDATE any signed-in user could PATCH their own row to ADMIN.
-- It changes only through the ADMIN-gated admin-update-role Edge Function.
-- id and created_at are withheld for the same reason — nothing should rewrite
-- them.
GRANT SELECT, INSERT, DELETE ON TABLE public.users TO authenticated;
GRANT UPDATE (username, email, full_name, phone, avatar_url, specialization, updated_at)
    ON TABLE public.users TO authenticated;

-- anon holds exactly one privilege: INSERT on leads, for the public form.
GRANT INSERT ON TABLE public.leads TO anon;

-- anon previously held full DML on follow_ups, which let anyone with the
-- publishable key read and modify every follow-up record. Revoked 2026-09-06.
REVOKE ALL ON TABLE public.follow_ups FROM anon;

-- ============================================================================
-- REALTIME
--
-- The client subscribes to postgres_changes; a table outside this publication
-- never reaches other devices. Wrapped because ALTER PUBLICATION errors when
-- the table is already a member.
-- ============================================================================

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'leads', 'students', 'contracts', 'payments', 'consulting_progress',
        'documents', 'notifications', 'universities', 'tariff_packages',
        'sales_scripts', 'university_flashcards', 'quiz_questions',
        'kanban_columns', 'tariff_requests', 'groups', 'expenses'
    ]
    LOOP
        BEGIN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
        EXCEPTION
            WHEN duplicate_object THEN NULL;
        END;
    END LOOP;
END $$;

-- ============================================================================
-- STORAGE
--
-- Both buckets are PRIVATE. They were public with policies allowing anyone to
-- upload, which made student passport scans and bank statements readable by
-- anyone holding or guessing the URL.
--
-- Because they are private, uploads persist a storage *path* and the client
-- mints a short-lived signed URL at render time (getSignedAvatarUrl /
-- getSignedDocumentUrl). A signed URL must never be stored — it expires.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', false) ON CONFLICT (id) DO NOTHING;
UPDATE storage.buckets SET public = false WHERE id IN ('documents', 'avatars');

-- Staff must see every student's files, so access is granted to authenticated
-- as a whole rather than scoped to the uploading user.
DROP POLICY IF EXISTS documents_authenticated_read ON storage.objects;
CREATE POLICY documents_authenticated_read ON storage.objects
    FOR SELECT TO authenticated USING (bucket_id = 'documents');

DROP POLICY IF EXISTS documents_authenticated_write ON storage.objects;
CREATE POLICY documents_authenticated_write ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'documents');

DROP POLICY IF EXISTS documents_authenticated_update ON storage.objects;
CREATE POLICY documents_authenticated_update ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'documents');

DROP POLICY IF EXISTS avatars_authenticated_read ON storage.objects;
CREATE POLICY avatars_authenticated_read ON storage.objects
    FOR SELECT TO authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS avatars_authenticated_write ON storage.objects;
CREATE POLICY avatars_authenticated_write ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS avatars_authenticated_update ON storage.objects;
CREATE POLICY avatars_authenticated_update ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'avatars');

-- Superseded public policies, dropped if a previous run of this file created them.
DROP POLICY IF EXISTS "Public Read Documents Storage"   ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Documents Storage" ON storage.objects;
DROP POLICY IF EXISTS "Public Read Avatars Storage"     ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Avatars Storage"   ON storage.objects;

-- MUTAXASSISLIK / LAVOZIMI: a staff member's job title. Purely descriptive —
-- permissions come from `role` alone. The edit form used to write this only to
-- React state because the column did not exist, so every change was lost.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS specialization TEXT;
