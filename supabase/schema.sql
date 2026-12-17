-- ============================================================================
-- DONG-EUN CONSULTING - DATABASE SCHEMA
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
    -- The CHECK below is dropped further down (2026-11-11): status now
    -- references kanban_columns.name, so staff can add and rename columns.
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

-- MUTAXASSISLIK / LAVOZIMI: a staff member's job title. Purely descriptive -
-- permissions come from `role` alone. The edit form used to write this only to
-- React state because the column did not exist, so every change was lost.
-- Must precede the column-level GRANT on public.users below.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS specialization TEXT;

-- SKA Korean certificate, recorded alongside TOPIK.
ALTER TABLE public.leads    ADD COLUMN IF NOT EXISTS ska_level TEXT DEFAULT 'Yo‘q';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS ska_level TEXT DEFAULT 'Yo‘q';

-- A lead may name several universities. desired_university stays as the first
-- choice; these hold the full list as names and as universities.id values.
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS desired_universities   JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS desired_university_ids JSONB DEFAULT '[]'::jsonb;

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

-- Policies are NOT defined here. Every access rule lives in
-- supabase/rls_policies.sql, which must be applied after this file.
--
-- This file used to create "FOR ALL TO authenticated USING (true)" policies,
-- on the theory that the UI enforced authorization. Permissive policies OR
-- together, so those overrode every narrower rule: any signed-in STUDENT could
-- read every passport and payment, and re-insert their own profile row as
-- ADMIN. Do not add policies back to this file.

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
-- id and created_at are withheld for the same reason - nothing should rewrite
-- them.
-- No INSERT/DELETE: accounts are created and removed only by Edge Functions.
GRANT SELECT ON TABLE public.users TO authenticated;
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
        'kanban_columns', 'tariff_requests', 'groups', 'expenses',
        'activity_logs', 'follow_ups'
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
-- getSignedDocumentUrl). A signed URL must never be stored - it expires.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', false) ON CONFLICT (id) DO NOTHING;
UPDATE storage.buckets SET public = false WHERE id IN ('documents', 'avatars');

-- Storage policies live in supabase/rls_policies.sql.

-- Superseded public policies, dropped if a previous run of this file created them.
DROP POLICY IF EXISTS "Public Read Documents Storage"   ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Documents Storage" ON storage.objects;
DROP POLICY IF EXISTS "Public Read Avatars Storage"     ON storage.objects;
DROP POLICY IF EXISTS "Public Insert Avatars Storage"   ON storage.objects;

-- ============================================================================
-- FILES LIVE IN STORAGE, NEVER IN A ROW
--
-- These columns hold a storage path ('<user_id>/avatar.jpg') or an absolute
-- URL, never the file itself. Staff avatars used to be saved as base64 data:
-- URLs in users.avatar_url - one 768 KB photo that every staff browser then
-- re-downloaded with the staff list on each sync. The constraints make the
-- database refuse that outright, whatever the client does.
-- ============================================================================

DO $$
DECLARE
    c RECORD;
BEGIN
    FOR c IN
        SELECT * FROM (VALUES
            ('users',     'avatar_url', 'users_avatar_url_not_inline'),
            ('students',  'avatar_url', 'students_avatar_url_not_inline'),
            ('documents', 'file_url',   'documents_file_url_not_inline')
        ) AS v(tbl, col, con)
    LOOP
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = c.con) THEN
            EXECUTE format(
                'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (%I IS NULL OR %I !~* %L)',
                c.tbl, c.con, c.col, c.col, '^(data|blob):'
            );
        END IF;
    END LOOP;
END $$;

-- The same rule for the audit trail: a logged before/after record carries the
-- avatar path, never the image. Two rows from before the rule held whole
-- base64 photos (139 KB and 769 KB); they were replaced by a placeholder.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_no_inline_files') THEN
        ALTER TABLE public.activity_logs ADD CONSTRAINT activity_logs_no_inline_files CHECK (
            coalesce(prev_value::text, '') !~* '"(data|blob):'
            AND coalesce(new_value::text, '') !~* '"(data|blob):'
        );
    END IF;
END $$;

-- Up to five logged call attempts per lead (CallAttempt in src/types). The lead
-- form recorded them from the start, but there was no column, so addLead and
-- updateLead dropped them and they vanished on the next sync.
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS call_attempts JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Help desk ("Yordam" in the top bar): a signed-in user reports a problem and
-- the admins are told on Telegram. Rows are written only by the help-desk
-- Edge Function, which stamps the sender from the JWT; the API has no insert
-- path, so a report cannot be filed under someone else's name.
CREATE TABLE IF NOT EXISTS public.support_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    user_name TEXT,
    user_role TEXT,
    area TEXT NOT NULL CHECK (area IN ('students','roadmap','documents','payments','leads','tariffs','profile','login','other')),
    message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
    page TEXT CHECK (char_length(page) <= 300),
    user_agent TEXT CHECK (char_length(user_agent) <= 500),
    status TEXT NOT NULL DEFAULT 'Yangi' CHECK (status IN ('Yangi', 'Hal qilindi')),
    telegram_sent_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_support_requests_created ON public.support_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_requests_user ON public.support_requests(user_id, created_at DESC);
ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;
-- Live list on /admin/requests. Added here, not in the realtime loop above,
-- because that loop runs before this table exists on a fresh install.
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.support_requests;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Help desk screenshot: an optional image attached to a report. The file lives
-- in the private "support" bucket under "<user_id>/<file>"; the row keeps the
-- path only, never the image.
ALTER TABLE public.support_requests ADD COLUMN IF NOT EXISTS screenshot_path TEXT;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'support_requests_screenshot_not_inline') THEN
        ALTER TABLE public.support_requests ADD CONSTRAINT support_requests_screenshot_not_inline
            CHECK (screenshot_path IS NULL OR screenshot_path !~* '^(data|blob):');
    END IF;
END $$;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('support', 'support', false, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- The 10-character minimum on a report was dropped (2026-10-10): a short note
-- plus a screenshot is often enough. Still not empty, still at most 500.
ALTER TABLE public.support_requests DROP CONSTRAINT IF EXISTS support_requests_message_check;
ALTER TABLE public.support_requests ADD CONSTRAINT support_requests_message_check
    CHECK (char_length(message) BETWEEN 1 AND 500);

-- One-time announcement cards (bottom-left, src/lib/announcements.ts). The
-- cards themselves live in code; a row here means "this user closed this
-- card", so it never shows again on any device. Kept out of localStorage per
-- CLAUDE.md: a browser-held flag would reappear on every other device.
CREATE TABLE IF NOT EXISTS public.announcement_dismissals (
    user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
    announcement_id TEXT NOT NULL CHECK (char_length(announcement_id) BETWEEN 1 AND 100),
    dismissed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, announcement_id)
);
ALTER TABLE public.announcement_dismissals ENABLE ROW LEVEL SECURITY;

-- A student's chosen universities as catalogue ids (universities.id), copied
-- from the lead at conversion (2026-10-24) so the student cabinet can show
-- them. desired_university keeps the first choice's name, but a name alone is
-- ambiguous: three are listed twice, once per programme level.
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS desired_university_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
-- Backfill students converted before the column existed. Only empty rows are
-- touched, so re-running this is harmless.
UPDATE public.students s
SET desired_university_ids = l.desired_university_ids
FROM public.leads l
WHERE l.id = s.lead_id
  AND s.desired_university_ids = '[]'::jsonb
  AND jsonb_typeof(l.desired_university_ids) = 'array'
  AND l.desired_university_ids <> '[]'::jsonb;

-- "Yangilandi" on a lead card (2026-11-05). The database owns leads.updated_at:
-- browsers used to send their own clock's time, so a wrong PC clock recorded a
-- wrong time, and saving the form with no changes made a lead look worked on.
-- A value sent by a client is now ignored.
--
-- pg_trigger_depth() > 1 means the update came from another trigger:
--   * follow_ups_touch_lead below, which changes nothing but updated_at.
--     Without this check the comparison would see no change and cancel it.
--   * Renaming a pipeline column (2026-11-11): leads_status_fkey is ON UPDATE
--     CASCADE, so the rename rewrites status on every lead in the column. That
--     is not work on the lead, so it keeps its updated_at; a person changing a
--     lead's status runs at depth 1 and still counts.
CREATE OR REPLACE FUNCTION public.leads_stamp_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $fn$
BEGIN
    IF pg_trigger_depth() > 1
       AND NEW.status IS DISTINCT FROM OLD.status
       AND (to_jsonb(NEW) - 'updated_at' - 'status') IS NOT DISTINCT FROM (to_jsonb(OLD) - 'updated_at' - 'status') THEN
        NEW.updated_at := OLD.updated_at;
    ELSIF pg_trigger_depth() > 1
       OR (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
        NEW.updated_at := now();
    ELSE
        NEW.updated_at := OLD.updated_at;
    END IF;
    RETURN NEW;
END
$fn$;

DROP TRIGGER IF EXISTS leads_stamp_updated_at ON public.leads;
CREATE TRIGGER leads_stamp_updated_at
    BEFORE UPDATE ON public.leads
    FOR EACH ROW EXECUTE FUNCTION public.leads_stamp_updated_at();

-- Adding a reminder or completing one is work on the lead, so it counts as an
-- update. Runs as the caller: follow_ups and leads are writable by the same
-- staff roles, so no extra privilege is needed.
CREATE OR REPLACE FUNCTION public.follow_ups_touch_lead()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $fn$
BEGIN
    UPDATE public.leads SET updated_at = now() WHERE id = NEW.lead_id;
    RETURN NULL;
END
$fn$;

DROP TRIGGER IF EXISTS follow_ups_touch_lead_insert ON public.follow_ups;
CREATE TRIGGER follow_ups_touch_lead_insert
    AFTER INSERT ON public.follow_ups
    FOR EACH ROW WHEN (NEW.lead_id IS NOT NULL)
    EXECUTE FUNCTION public.follow_ups_touch_lead();

DROP TRIGGER IF EXISTS follow_ups_touch_lead_complete ON public.follow_ups;
CREATE TRIGGER follow_ups_touch_lead_complete
    AFTER UPDATE OF completed ON public.follow_ups
    FOR EACH ROW WHEN (NEW.lead_id IS NOT NULL AND OLD.completed IS DISTINCT FROM NEW.completed)
    EXECUTE FUNCTION public.follow_ups_touch_lead();

-- Trigger-only; not callable through /rest/v1/rpc.
REVOKE EXECUTE ON FUNCTION public.leads_stamp_updated_at(), public.follow_ups_touch_lead()
    FROM PUBLIC, anon, authenticated;

-- Custom pipeline columns (2026-11-11). leads.status used to be a fixed list
-- of ten (leads_status_check), so once all ten had a column nothing could be
-- added or renamed. The column set is now the list: leads.status references
-- kanban_columns.name.
--   * ON UPDATE CASCADE: renaming a column moves its leads in the same
--     statement, so no lead is left on a name that no longer exists.
--   * ON DELETE RESTRICT: a column that still holds leads cannot be deleted.
-- Three names are hardcoded elsewhere and may not be renamed or deleted:
-- 'Yangi Murojaat' (column default, the anon insert policy), 'Shartnoma
-- Tuzildi' and 'Talabaga Aylantirildi' (conversion, leads_guard_converted_status).
-- Mirrored by SYSTEM_LEAD_STATUSES in src/types/index.ts.
ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_status_check;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'kanban_columns_name_check') THEN
        ALTER TABLE public.kanban_columns ADD CONSTRAINT kanban_columns_name_check
            CHECK (name = btrim(name) AND char_length(name) BETWEEN 1 AND 40);
    END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS kanban_columns_name_ci ON public.kanban_columns (lower(name));

-- A fresh install starts with the ten agreed stages; an existing board only
-- gets back the three system columns if they are somehow missing.
INSERT INTO public.kanban_columns (id, name, position)
SELECT s.name, s.name, s.pos
FROM (VALUES
    ('Yangi Murojaat', 0), ('Aloqaga Chiqildi', 1), ('Qayta Bog‘lanish', 2),
    ('Qiziqish Bildirdi', 3), ('Konsultatsiyaga Yozildi', 4), ('Konsultatsiyada', 5),
    ('Taklif Berildi', 6), ('Shartnoma Tuzildi', 7), ('Talabaga Aylantirildi', 8),
    ('Rad Etildi', 9)
) AS s(name, pos)
WHERE NOT EXISTS (SELECT 1 FROM public.kanban_columns)
   OR s.name IN ('Yangi Murojaat', 'Shartnoma Tuzildi', 'Talabaga Aylantirildi')
ON CONFLICT DO NOTHING;
-- Any status a lead already carries gets a column, so the foreign key below
-- can be added and no lead is hidden.
INSERT INTO public.kanban_columns (id, name, position)
SELECT DISTINCT l.status, l.status, 1000
FROM public.leads l
WHERE NOT EXISTS (SELECT 1 FROM public.kanban_columns k WHERE k.name = l.status)
ON CONFLICT DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'leads_status_fkey') THEN
        ALTER TABLE public.leads ADD CONSTRAINT leads_status_fkey
            FOREIGN KEY (status) REFERENCES public.kanban_columns(name)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);

CREATE OR REPLACE FUNCTION public.kanban_columns_guard_system()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
begin
  if old.name in ('Yangi Murojaat', 'Shartnoma Tuzildi', 'Talabaga Aylantirildi')
     and (tg_op = 'DELETE' or new.name is distinct from old.name) then
    raise exception '"%" tizim bosqichi: uni o‘chirib yoki nomini o‘zgartirib bo‘lmaydi', old.name
      using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end
$$;
DROP TRIGGER IF EXISTS kanban_columns_guard_system ON public.kanban_columns;
CREATE TRIGGER kanban_columns_guard_system
    BEFORE UPDATE OF name OR DELETE ON public.kanban_columns
    FOR EACH ROW EXECUTE FUNCTION public.kanban_columns_guard_system();

-- ACCOUNTANT (Buxgalter), added 2026-12-17: sees what ADMIN sees and changes
-- nothing. The read-only part lives in rls_policies.sql (can_read_all());
-- here it only has to be a storable role. The inline CHECK above is named
-- users_role_check by Postgres, so it is rebuilt under that name.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_check
    CHECK (role IN ('STUDENT', 'CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN', 'ACCOUNTANT'));
