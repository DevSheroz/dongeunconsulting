-- ====================================================================
-- DONG-EUN CONSULTING - CENTRAL DATABASE SCHEMA & SEED DATA
-- Central PostgreSQL Database Schema for Supabase
-- Single Source of Truth for Multi-User Realtime Synchronization
-- ====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS & ROLES
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('STUDENT', 'CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN')),
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. LEADS (CRM)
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
    lead_source TEXT NOT NULL CHECK (lead_source IN ('Instagram', 'Telegram', 'Website', 'Referral', 'Friend', 'Acquaintance', 'Banner', 'Call Center', 'Other', 'Unknown')),
    status TEXT NOT NULL DEFAULT 'Yangi Murojaat' CHECK (status IN (
        'Yangi Murojaat',
        'Aloqaga Chiqildi',
        'Qiziqish Bildirdi',
        'Konsultatsiyaga Yozildi',
        'Konsultatsiyada',
        'Taklif Berildi',
        'Qayta Bog‘lanish',
        'Shartnoma Tuzildi',
        'Talabaga Aylantirildi',
        'Rad Etildi'
    )),
    responsible_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    responsible_name TEXT,
    notes TEXT,
    last_contact TIMESTAMPTZ DEFAULT NOW(),
    next_followup TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migration for existing leads table schema compatibility
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS responsible_name TEXT;

-- 3. TARIFFS MATRIX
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

-- 4. CONSULTANTS
CREATE TABLE IF NOT EXISTS public.consultants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    specialization TEXT DEFAULT 'Koreya Ta’limi',
    active_students_count INT DEFAULT 0,
    rating NUMERIC(3,2) DEFAULT 5.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. STUDENTS
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_code TEXT UNIQUE NOT NULL,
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
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. CONTRACTS
CREATE TABLE IF NOT EXISTS public.contracts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_code TEXT UNIQUE NOT NULL,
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

-- 7. PAYMENTS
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

-- 8. CONSULTING ROADMAP (16 STAGES)
CREATE TABLE IF NOT EXISTS public.consulting_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    stage_number INT NOT NULL CHECK (stage_number BETWEEN 1 AND 16),
    stage_name TEXT NOT NULL,
    status TEXT DEFAULT 'Boshlanmagan' CHECK (status IN ('Boshlanmagan', 'Jarayonda', 'Tugallangan', 'Muammo mavjud')),
    notes TEXT,
    percentage INT DEFAULT 0,
    updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(student_id, stage_number)
);

-- 9. DOCUMENTS CHECKLIST (15 DOC TYPES)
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
    UNIQUE(student_id, doc_type)
);

-- 10. FOLLOW-UPS
CREATE TABLE IF NOT EXISTS public.follow_ups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    follow_up_date TIMESTAMPTZ NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    target_role TEXT,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS target_role TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS student_id UUID;

-- 12. ACTIVITY LOGS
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

-- 13. UNIVERSITIES
CREATE TABLE IF NOT EXISTS public.universities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    korean_name TEXT,
    location TEXT NOT NULL, -- Seoul or Outside Seoul
    category TEXT,
    tuition_display TEXT,
    application_fee_display TEXT,
    age_limit_display TEXT,
    dormitory_info TEXT,
    majors TEXT[] DEFAULT '{}',
    requirements TEXT[] DEFAULT '{}',
    kdb_requirement_usd NUMERIC DEFAULT 8000.00,
    topik_required TEXT,
    website TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS tuition_display TEXT;
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS application_fee_display TEXT;
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS age_limit_display TEXT;
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS dormitory_info TEXT;
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS majors TEXT[] DEFAULT '{}';
ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS requirements TEXT[] DEFAULT '{}';

-- RLS POLICIES (Supabase Row Level Security)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tariffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consulting_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;

-- Allow authenticated and anon access for demo dev environment
CREATE POLICY "Public Read Tariffs" ON public.tariffs FOR SELECT USING (true);
CREATE POLICY "Public Users Access" ON public.users FOR ALL USING (true);
CREATE POLICY "Public Leads Access" ON public.leads FOR ALL USING (true);
CREATE POLICY "Public Students Access" ON public.students FOR ALL USING (true);
CREATE POLICY "Public Consultants Access" ON public.consultants FOR ALL USING (true);
CREATE POLICY "Public Contracts Access" ON public.contracts FOR ALL USING (true);
CREATE POLICY "Public Payments Access" ON public.payments FOR ALL USING (true);
CREATE POLICY "Public Documents Access" ON public.documents FOR ALL USING (true);
CREATE POLICY "Public Consulting Progress Access" ON public.consulting_progress FOR ALL USING (true);
CREATE POLICY "Public Followups Access" ON public.follow_ups FOR ALL USING (true);
CREATE POLICY "Public Notifications Access" ON public.notifications FOR ALL USING (true);
CREATE POLICY "Public Logs Access" ON public.activity_logs FOR ALL USING (true);
CREATE POLICY "Public Universities Access" ON public.universities FOR ALL USING (true);

-- SEED DATA SETUP
-- 1. Default Users (Demo Accounts)
INSERT INTO public.users (id, username, email, full_name, role, phone) VALUES
('11111111-1111-1111-1111-111111111111', 'talaba', 'talaba@dongeun.uz', 'Ali Valiyev (Talaba)', 'STUDENT', '+998 90 123-45-67'),
('22222222-2222-2222-2222-222222222222', 'konsultant', 'konsultant@dongeun.uz', 'Sardor Rahimiv (Konsultant)', 'CONSULTANT', '+998 91 234-56-78'),
('33333333-3333-3333-3333-333333333333', 'callcenter', 'callcenter@dongeun.uz', 'Malika Odilova (Call Center)', 'CALL_CENTER', '+998 93 345-67-89'),
('44444444-4444-4444-4444-444444444444', 'rahbar', 'rahbar@dongeun.uz', 'Donyor Qodirov (Rahbar)', 'DIRECTOR', '+998 97 456-78-90'),
('55555555-5555-5555-5555-555555555555', 'admin', 'admin@dongeun.uz', 'Kholikov Botirali (Admin)', 'ADMIN', '+998 87 105-17-70')
ON CONFLICT (username) DO NOTHING;

-- 2. Consultant Profile
INSERT INTO public.consultants (id, user_id, full_name, phone, specialization) VALUES
('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'Sardor Rahimov', '+998 91 234-56-78', 'Koreya Universitetlari va Vizalari')
ON CONFLICT (id) DO NOTHING;

-- 3. Official Tariffs Matrix
INSERT INTO public.tariffs (category_code, category_name, tariff_name, price_usd, price_display, description, includes) VALUES
('TIL_NO_TOPIK', 'TIL KURSI — TOPIKSIZ', 'Premium', 10500, '$10,500', 'To‘liq Koreya til kursi va viza kafolati paketi', ARRAY['1-year contract', '4-month KDB bank shot', 'Air ticket', '6-month dormitory']),
('TIL_NO_TOPIK', 'TIL KURSI — TOPIKSIZ', 'Standard', 1800, '$1,800', 'Standart til kursi konsultatsiyasi', ARRAY['Shartnoma va hujjatlar tayyorlash', 'Universitetga ariza topshirish']),
('TIL_TOPIK_1', 'TIL KURSI — TOPIK 1', 'Premium', 10500, '$10,500', 'TOPIK 1 darajadagilar uchun premium paket', ARRAY['1-year contract', '4-month KDB bank shot', 'Air ticket', '6-month dormitory']),
('TIL_TOPIK_1', 'TIL KURSI — TOPIK 1', 'Standard', 1800, '$1,800', 'TOPIK 1 darajadagilar uchun standart paket', ARRAY['Hujjatlar va viza ko‘magi']),
('KASB_TOPIK_2', 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', 'Econom', 400, '$400', 'Boshlang‘ich konsultatsiya va ariza paketi', ARRAY['Konsultatsiya va hujjat tekshiruvi']),
('KASB_TOPIK_2', 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', 'Standard', 1200, '$1,200', 'Standart kasbiy ta’lim paketi', ARRAY['Hujjat yig‘ish', 'Universitet tanlash', 'Viza ko‘magi']),
('KASB_TOPIK_2', 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', 'Premium', 5000, '$5,000', 'Kengaytirilgan premium kasbiy ta’lim paketi', ARRAY['Barcha xizmatlar', 'Koreyada kutib olish']),
('ELECTRON_VIZA', 'KASBIY TA’LIM ELECTRON VIZA', 'Premium', 5500, '$5,500', 'Electron viza premium paketi ($400 oldindan, qolgani vizadan so‘ng)', ARRAY['Vizadan so‘ng to‘lov imkoniyati', 'Viza ko‘magi']),
('ELECTRON_VIZA', 'KASBIY TA’LIM ELECTRON VIZA', 'Standart+', 3000, '$3,000', 'Electron viza standart+ paketi ($400 oldindan)', ARRAY['Hujjatlar tayyorlash va topshirish']),
('ELECTRON_VIZA', 'KASBIY TA’LIM ELECTRON VIZA', 'Standard', 1500, '$1,500', 'Electron viza standart paketi ($400 oldindan)', ARRAY['Konsultatsiya va hujjatlar']),
('BACHELOR', 'BAKALAVR — TOPIK 3 / IELTS 5.5', 'Econom', 400, '$400', 'Bakalavr bazaviy konsultatsiya paketi', ARRAY['Ariza topshirish']),
('BACHELOR', 'BAKALAVR — TOPIK 3 / IELTS 5.5', 'Standard', 1200, '$1,200', 'Bakalavr to‘liq xizmat paketi', ARRAY['Universitet va grant arizalari']),
('BACHELOR', 'BAKALAVR — TOPIK 3 / IELTS 5.5', 'Premium', 0, 'Kelishiladi', 'Individusal bakalavr paketi', ARRAY['Shaxsiy prorektor arizalari']),
('MASTER', 'MAGISTRATURA — TOPIK 3 / IELTS 5.5', 'Econom', 400, '$400', 'Magistratura bazaviy paketi', ARRAY['Professoringiz bilan bog‘lanish']),
('MASTER', 'MAGISTRATURA — TOPIK 3 / IELTS 5.5', 'Standard', 1200, '$1,200', 'Magistratura to‘liq konsultatsiyasi', ARRAY['Grant va stipendiya arizalari']),
('MASTER', 'MAGISTRATURA — TOPIK 3 / IELTS 5.5', 'Premium', 0, 'Kelishiladi', 'Individual Magistratura paketi', ARRAY['To‘liq akademik hamrohlik'])
ON CONFLICT DO NOTHING;

-- 4. Initial Demo Leads
INSERT INTO public.leads (first_name, last_name, phone, telegram, interested_program, topik_level, ielts_score, desired_university, lead_source, status, notes) VALUES
('Jasur', 'Karimov', '+998 90 987-65-43', '@jasur_k', 'TIL KURSI — TOPIKSIZ', 'Yo‘q', 'Yo‘q', 'Hanyang University', 'Instagram', 'Yangi Murojaat', 'Koreya til kursi bo‘yicha murojaat qildi.'),
('Nigora', 'Umarova', '+998 93 876-54-32', '@nigora_u', 'BAKALAVR — TOPIK 3 / IELTS 5.5', 'TOPIK 3', '6.0', 'Sejong University', 'Telegram', 'Shartnoma Tuzildi', 'Hujjatlari tayyor, shartnoma imzolandi. Talabaga aylantirish kutilmoqda.'),
('Bekzod', 'Toshmatov', '+998 94 765-43-21', '@bekzod_t', 'KASBIY TA’LIM ELECTRON VIZA', 'TOPIK 2', '5.5', 'Inha University', 'Call Center', 'Konsultatsiyada', 'Electron viza imkoniyatlarini so‘radi.')
ON CONFLICT DO NOTHING;

-- 5. REALTIME PUBLICATION SETUP
ALTER PUBLICATION supabase_realtime ADD TABLE public.leads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
ALTER PUBLICATION supabase_realtime ADD TABLE public.contracts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.consulting_progress;
ALTER PUBLICATION supabase_realtime ADD TABLE public.documents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- 6. STORAGE BUCKETS SETUP
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;

CREATE POLICY "Public Read Documents Storage" ON storage.objects FOR SELECT USING (bucket_id = 'documents');
CREATE POLICY "Public Insert Documents Storage" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents');
CREATE POLICY "Public Read Avatars Storage" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Public Insert Avatars Storage" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');

