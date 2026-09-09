import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Lead,
  Student,
  Contract,
  Payment,
  DocumentItem,
  RoadmapStage,
  ActivityLog,
  LeadStatus,
  NotificationItem,
  UserRole,
  StageStatus,
  FollowUp,
  University,
  Consultant,
  Expense,
  SalesScript,
  QuizQuestion,
} from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { OFFICIAL_ROADMAP_STAGES, OFFICIAL_DOCUMENT_TYPES } from '../utils/formatters';
import { DONG_EUN_UNIVERSITIES } from '../data/universitiesData';
import { SALES_SCRIPTS_DATA, QUIZ_QUESTIONS_DATA } from '../data/salesScriptsData';
import { useNotifications } from './NotificationContext';

export interface EmployeeRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  username: string;
  password?: string;
  role: UserRole;
  specialization: string;
  status: 'Active' | 'Inactive';
  phone_verified?: boolean;
  avatar_url?: string;
  created_at: string;
}

export interface TariffChangeRequest {
  id: string;
  student_id: string;
  student_name: string;
  old_package: string;
  new_package: string;
  new_price: string;
  numeric_price: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requested_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

// Initial Mock Seed Data
const SEED_EMPLOYEES: EmployeeRecord[] = [
  {
    id: 'emp-1',
    full_name: 'Botirali Kholikov',
    phone: '+998 90 123-45-67',
    email: 'sardor@dongeun.uz',
    username: 'konsultant',
    password: 'konsultant123',
    role: 'CONSULTANT',
    specialization: 'Seul & Incheon Universitetlari Bo‘yicha Bosh Konsultant',
    status: 'Active',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
  },
  {
    id: 'emp-2',
    full_name: 'Mohichehra Hasanboyeva',
    phone: '+998 93 987-65-43',
    email: 'malika@dongeun.uz',
    username: 'callcenter',
    password: 'callcenter123',
    role: 'CALL_CENTER',
    specialization: 'Lidlar Boshqaruvi va Call Center Operatori',
    status: 'Active',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
  {
    id: 'emp-3',
    full_name: 'Hoshimov Odilbek',
    phone: '+998 94 555-44-33',
    email: 'rahbar@dongeun.uz',
    username: 'rahbar',
    password: 'rahbar123',
    role: 'DIRECTOR',
    specialization: 'Kompaniya Direktori va Bosh Boshqaruvchi',
    status: 'Active',
    created_at: new Date(Date.now() - 120 * 86400000).toISOString(),
  },
  {
    id: 'emp-4',
    full_name: 'Botirali Kholikov',
    phone: '+998 90 777-88-99',
    email: 'admin@dongeun.uz',
    username: 'admin',
    password: 'admin123',
    role: 'ADMIN',
    specialization: 'Tizim Bosh Administratori va IT Arxitektor',
    status: 'Active',
    created_at: new Date(Date.now() - 150 * 86400000).toISOString(),
  },
];

export const SEED_LEADS: Lead[] = [
  {
    id: 'l-101',
    first_name: 'Jasur',
    last_name: 'Karimov',
    phone: '+998 90 987-65-43',
    telegram: '@jasur_k',
    dob: '2004-05-15',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Hanyang University',
    lead_source: 'Instagram',
    status: 'Yangi Murojaat',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Koreya til kursi bo‘yicha murojaat qildi.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-102',
    first_name: 'Nigora',
    last_name: 'Umarova',
    phone: '+998 93 876-54-32',
    telegram: '@nigora_u',
    dob: '2003-11-20',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Sejong University',
    lead_source: 'Telegram',
    status: 'Shartnoma Tuzildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Hujjatlari tayyor, shartnoma imzolandi. Talabaga aylantirish tugmasi faol.',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-103',
    first_name: 'Bekzod',
    last_name: 'Toshmatov',
    phone: '+998 94 765-43-21',
    telegram: '@bekzod_t',
    dob: '2002-03-10',
    interested_program: 'KASBIY TA’LIM ELECTRON VIZA',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    desired_university: 'Inha University',
    lead_source: 'Call Center',
    status: 'Konsultatsiyada',
    responsible_name: 'Botirali Kholikov',
    notes: 'Electron viza imkoniyatlarini so‘radi.',
    created_at: new Date(Date.now() - 172800000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-104',
    first_name: 'Sardorbek',
    last_name: 'Kimsanov',
    phone: '+998 90 111-22-33',
    telegram: '@sardor_kimsanov',
    dob: '2004-01-18',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 2',
    ielts_score: 'Yo‘q',
    desired_university: 'Kookmin University',
    lead_source: 'Website',
    status: 'Yangi Murojaat',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Veb-sayt orqali bakalavr dasturiga ariza qoldirdi.',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-105',
    first_name: 'Nozima',
    last_name: 'Soliyeva',
    phone: '+998 91 222-33-44',
    telegram: '@nozima_s',
    dob: '2003-09-05',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Gachon University',
    lead_source: 'Instagram',
    status: 'Aloqaga Chiqildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Instagram Direct orqali aloqaga chiqildi. Ota-onasi bilan maslahatlashmoqda.',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-106',
    first_name: 'Jahongir',
    last_name: 'Qodirov',
    phone: '+998 93 333-44-55',
    telegram: '@jahongir_q',
    dob: '2002-12-12',
    interested_program: 'KASBIY TA’LIM ELECTRON VIZA',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    desired_university: 'Kyung Hee University',
    lead_source: 'Referral',
    status: 'Qiziqish Bildirdi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Do‘sti tavsiyasi bilan murojaat qildi. E-Viza bo‘yicha batafsil ma’lumot berildi.',
    created_at: new Date(Date.now() - 14400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-107',
    first_name: 'Sevinch',
    last_name: 'Yuldasheva',
    phone: '+998 95 444-55-66',
    telegram: '@sevinch_y',
    dob: '2004-07-25',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.5',
    desired_university: 'Ewha Womans University',
    lead_source: 'Telegram',
    status: 'Konsultatsiyaga Yozildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Juma kuni soat 15:00 ga ofis konsultatsiyasiga yozildi.',
    created_at: new Date(Date.now() - 28800000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-108',
    first_name: 'Sherzod',
    last_name: 'Mirzayev',
    phone: '+998 97 555-66-77',
    telegram: '@sherzod_m',
    dob: '2001-02-14',
    interested_program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 4',
    ielts_score: '7.0',
    desired_university: 'Seoul National University',
    lead_source: 'Website',
    status: 'Taklif Berildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Grant dasturlari va stipendiya paketlari taklif qilindi.',
    created_at: new Date(Date.now() - 43200000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-109',
    first_name: 'Dilfuza',
    last_name: 'Qosimova',
    phone: '+998 99 666-77-88',
    telegram: '@dilfuza_q',
    dob: '2003-04-30',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Chung-Ang University',
    lead_source: 'Call Center',
    status: 'Qayta Bog‘lanish',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Dushanba kuni qayta qo‘ng‘iroq qilish so‘ralgan.',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-110',
    first_name: 'Farrux',
    last_name: 'Murodov',
    phone: '+998 90 777-88-99',
    telegram: '@farrux_m',
    dob: '2002-08-19',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Dongguk University',
    lead_source: 'Instagram',
    status: 'Shartnoma Tuzildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Shartnoma tuzildi, to‘lov kvitansiyasi kutilmoqda.',
    created_at: new Date(Date.now() - 100000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-111',
    first_name: 'Madinabonu',
    last_name: 'Azimova',
    phone: '+998 91 888-99-00',
    telegram: '@madina_a',
    dob: '2004-10-10',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Konkuk University',
    lead_source: 'Telegram',
    status: 'Talabaga Aylantirildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Muvaffaqiyatli shartnoma imzolandi va talabalar bazasiga ko‘chirildi.',
    created_at: new Date(Date.now() - 120000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-112',
    first_name: 'Otabek',
    last_name: 'Sharipov',
    phone: '+998 93 999-00-11',
    telegram: '@otabek_sh',
    dob: '2000-06-06',
    interested_program: 'KASBIY TA’LIM ELECTRON VIZA',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Ajou University',
    lead_source: 'Website',
    status: 'Rad Etildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Boshqa davlatga ketishga qaror qildi.',
    created_at: new Date(Date.now() - 150000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-113',
    first_name: 'Gulnoza',
    last_name: 'Hasanova',
    phone: '+998 94 123-11-22',
    telegram: '@gulnoza_h',
    dob: '2003-03-03',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    desired_university: 'Yeungnam University',
    lead_source: 'Call Center',
    status: 'Yangi Murojaat',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Telefon orqali yangi murojaat tushdi.',
    created_at: new Date(Date.now() - 1800000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-114',
    first_name: 'Ulug‘bek',
    last_name: 'Sobirov',
    phone: '+998 97 234-22-33',
    telegram: '@ulugbek_s',
    dob: '2002-09-09',
    interested_program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    desired_university: 'Korea University',
    lead_source: 'Referral',
    status: 'Aloqaga Chiqildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Magistratura grantlari bo‘yicha suhbatlashildi.',
    created_at: new Date(Date.now() - 5400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-115',
    first_name: 'Diyora',
    last_name: 'Saidova',
    phone: '+998 99 345-33-44',
    telegram: '@diyora_s',
    dob: '2004-11-11',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Pusan National University',
    lead_source: 'Instagram',
    status: 'Qiziqish Bildirdi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Pusan shahri universitetlariga qiziqdi.',
    created_at: new Date(Date.now() - 9000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-116',
    first_name: 'Abdurahmon',
    last_name: 'Fayzullayev',
    phone: '+998 90 456-44-55',
    telegram: '@abdurahmon_f',
    dob: '2001-05-05',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Hanyang University',
    lead_source: 'Telegram',
    status: 'Konsultatsiyaga Yozildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Onlayn Zoom konsultatsiyaga yozildi.',
    created_at: new Date(Date.now() - 18000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-117',
    first_name: 'Zulayho',
    last_name: 'Nodirova',
    phone: '+998 91 567-55-66',
    telegram: '@zulayho_n',
    dob: '2003-01-15',
    interested_program: 'KASBIY TA’LIM ELECTRON VIZA',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    desired_university: 'Sejong University',
    lead_source: 'Website',
    status: 'Konsultatsiyada',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Ofisda yuzma-yuz konsultatsiya o‘tkazilmoqda.',
    created_at: new Date(Date.now() - 25000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-118',
    first_name: 'Humoyun',
    last_name: 'Ahmadjonov',
    phone: '+998 93 678-66-77',
    telegram: '@humoyun_a',
    dob: '2002-07-07',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    desired_university: 'Kookmin University',
    lead_source: 'Call Center',
    status: 'Taklif Berildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Kookmin University bakalavr yo‘nalishi taklifi berildi.',
    created_at: new Date(Date.now() - 35000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-119',
    first_name: 'Mohira',
    last_name: 'Latipova',
    phone: '+998 95 789-77-88',
    telegram: '@mohira_l',
    dob: '2004-02-28',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Inha University',
    lead_source: 'Instagram',
    status: 'Qayta Bog‘lanish',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Hujjatlarini ko‘rib chiqib javob berishi kerak.',
    created_at: new Date(Date.now() - 50000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-120',
    first_name: 'Sirojiddin',
    last_name: 'Nabiyev',
    phone: '+998 97 890-88-99',
    telegram: '@sirojiddin_n',
    dob: '2001-12-01',
    interested_program: 'KASBIY TA’LIM ELECTRON VIZA',
    topik_level: 'TOPIK 2',
    ielts_score: 'Yo‘q',
    desired_university: 'Gachon University',
    lead_source: 'Telegram',
    status: 'Shartnoma Tuzildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'E-Viza shartnomasi imzolandi. Talabaga aylantirish kutilmoqda.',
    created_at: new Date(Date.now() - 70000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-121',
    first_name: 'Akmal',
    last_name: 'Karimov',
    phone: '+998 99 901-99-00',
    telegram: '@akmal_k',
    dob: '2003-06-20',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Sungkyunkwan University',
    lead_source: 'Referral',
    status: 'Yangi Murojaat',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Koreys tili 0 dan o‘rganish va til kursiga ariza qoldirgan.',
    created_at: new Date(Date.now() - 900000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-122',
    first_name: 'Munira',
    last_name: 'Jalilova',
    phone: '+998 90 012-00-11',
    telegram: '@munira_j',
    dob: '2002-10-05',
    interested_program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Seoul National University',
    lead_source: 'Website',
    status: 'Aloqaga Chiqildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Diplomi bilan tanishib chiqildi va maslahat berildi.',
    created_at: new Date(Date.now() - 4000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-123',
    first_name: 'Feruza',
    last_name: 'Hamidova',
    phone: '+998 91 123-45-67',
    telegram: '@feruza_h',
    dob: '2004-08-14',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Dong-A University',
    lead_source: 'Call Center',
    status: 'Qiziqish Bildirdi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Dong-A universiteti Law & Politics yo‘nalishiga qiziqmoqda.',
    created_at: new Date(Date.now() - 11000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-124',
    first_name: 'Javohir',
    last_name: 'Ergashev',
    phone: '+998 93 234-56-78',
    telegram: '@javohir_e',
    dob: '2003-04-12',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    desired_university: 'Hanyang University',
    lead_source: 'Instagram',
    status: 'Konsultatsiyaga Yozildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Shanba kuni soat 11:00 dagi shaxsiy suhbatga yozilgan.',
    created_at: new Date(Date.now() - 22000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-125',
    first_name: 'Doniyor',
    last_name: 'Ismoilov',
    phone: '+998 94 345-67-89',
    telegram: '@doniyor_i',
    dob: '2002-01-22',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Kyung Hee University',
    lead_source: 'Telegram',
    status: 'Konsultatsiyada',
    responsible_name: 'Botirali Kholikov',
    notes: 'Hozirda ofisda mutaxassis bilan shartnoma shartlarini muhokama qilmoqda.',
    created_at: new Date(Date.now() - 30000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-126',
    first_name: 'Kamola',
    last_name: 'Rustamova',
    phone: '+998 95 456-78-90',
    telegram: '@kamola_r',
    dob: '2004-09-01',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.5',
    desired_university: 'Sejong University',
    lead_source: 'Referral',
    status: 'Taklif Berildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Sejong University 50% chegirmali grant paketi taklif etildi.',
    created_at: new Date(Date.now() - 45000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-127',
    first_name: 'Boburmirzo',
    last_name: 'Alimov',
    phone: '+998 97 567-89-01',
    telegram: '@bobur_a',
    dob: '2003-02-18',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Inha University',
    lead_source: 'Website',
    status: 'Qayta Bog‘lanish',
    responsible_name: 'Botirali Kholikov',
    notes: 'Bank kvitansiyasini olib kelishini aytgan.',
    created_at: new Date(Date.now() - 60000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-128',
    first_name: 'Malika',
    last_name: 'Zokirova',
    phone: '+998 99 678-90-12',
    telegram: '@malika_z',
    dob: '2001-08-30',
    interested_program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 5',
    ielts_score: '7.5',
    desired_university: 'Yonsei University',
    lead_source: 'Call Center',
    status: 'Talabaga Aylantirildi',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Yonsei universiteti magistratura talabalar bazasiga muvaffaqiyatli qo‘shildi.',
    created_at: new Date(Date.now() - 95000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-129',
    first_name: 'Azizbek',
    last_name: 'Tursunov',
    phone: '+998 90 789-01-23',
    telegram: '@azizbek_t',
    dob: '2004-12-05',
    interested_program: 'TIL KURSI — TOPIKSIZ',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    desired_university: 'Kookmin University',
    lead_source: 'Instagram',
    status: 'Yangi Murojaat',
    responsible_name: 'Mohichehra Hasanboyeva',
    notes: 'Instagram Direct orqali yangi ariza kelib tushdi.',
    created_at: new Date(Date.now() - 300000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'l-130',
    first_name: 'Dilshodbek',
    last_name: 'Rayimov',
    phone: '+998 91 890-12-34',
    telegram: '@dilshod_r',
    dob: '2002-05-25',
    interested_program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    desired_university: 'Hanyang University',
    lead_source: 'Telegram',
    status: 'Shartnoma Tuzildi',
    responsible_name: 'Botirali Kholikov',
    notes: 'Hujjatlar to‘liq, shartnoma imzolandi. Talabaga aylantirish tugmasi tayyor.',
    created_at: new Date(Date.now() - 80000000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// 30 Realistic Test Students Across Various Stages & Universities
const SEED_STUDENTS: Student[] = [
  {
    id: 's-201',
    student_code: 'DE-2026-001',
    full_name: 'Ali Valiyev',
    phone: '+998 90 123-45-67',
    telegram: '@ali_valiyev',
    dob: '2003-08-12',
    passport_info: 'FA1234567',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Toshkent Axborot Texnologiyalari Kolleji',
    desired_university: 'Kookmin University',
    desired_major: 'Computer Science',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '2-bosqich: Ta’lim yo‘nalishini tanlash jarayonida',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-202',
    student_code: 'DE-2026-002',
    full_name: 'Shahlo Rahimova',
    phone: '+998 91 987-65-43',
    telegram: '@shahlo_r',
    dob: '2001-04-22',
    passport_info: 'FB9876543',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    education: 'O‘zbekiston Milliy Universiteti',
    desired_university: 'Seoul National University',
    desired_major: 'International Relations',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Completed',
    payment_status: 'To‘liq to‘langan',
    notes: '16-bosqich: Koreyaga yetib borib o‘qishni boshladi',
    created_at: new Date(Date.now() - 120 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-203',
    student_code: 'DE-2026-003',
    full_name: 'Bekzod Toshmatov',
    phone: '+998 94 765-43-21',
    telegram: '@bekzod_t',
    dob: '2002-03-10',
    passport_info: 'FC5554433',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Samarqand Davlat Kolleji',
    desired_university: 'Inha University',
    desired_major: 'Logistics Technology',
    program: 'KASBIY TA’LIM ELECTRON VIZA',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '8-bosqich: Viza arizasi topshirildi',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-204',
    student_code: 'DE-2026-004',
    full_name: 'Nigora Umarova',
    phone: '+998 93 876-54-32',
    telegram: '@nigora_u',
    dob: '2003-11-20',
    passport_info: 'FD4443322',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    education: 'Toshkent Moliya Kolleji',
    desired_university: 'Sejong University',
    desired_major: 'Hospitality Management',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '4-bosqich: Mutaxassislik tanlash',
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-205',
    student_code: 'DE-2026-005',
    full_name: 'Jasur Karimov',
    phone: '+998 90 987-65-43',
    telegram: '@jasur_k',
    dob: '2004-05-15',
    passport_info: 'FE1112233',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    education: 'Farg‘ona 1-sonli Maktab',
    desired_university: 'Hanyang University',
    desired_major: 'Koreys Tili Kursi',
    program: 'TIL KURSI — TOPIKSIZ',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '1-bosqich: Boshlang‘ich konsultatsiya',
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-206',
    student_code: 'DE-2026-006',
    full_name: 'Sardorbek Kimsanov',
    phone: '+998 97 111-22-33',
    telegram: '@sardor_k',
    dob: '2002-09-05',
    passport_info: 'FF9988776',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    education: 'Andijon Texnikol',
    desired_university: 'Yonsei University',
    desired_major: 'Koreys Tili Intensiv',
    program: 'TIL KURSI — TOPIK 1',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '6-bosqich: Hujjatlar yig‘ish',
    created_at: new Date(Date.now() - 50 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-207',
    student_code: 'DE-2026-007',
    full_name: 'Madinabonu Azimova',
    phone: '+998 99 222-33-44',
    telegram: '@madina_a',
    dob: '2000-12-01',
    passport_info: 'FG7766554',
    topik_level: 'TOPIK 5',
    ielts_score: '7.0',
    education: 'Jahon Tillari Universiteti',
    desired_university: 'Korea University',
    desired_major: 'MBA Business Admin',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '12-bosqich: Elchixona suhbati kutilmoqda',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-208',
    student_code: 'DE-2026-008',
    full_name: 'Javohir Ergashev',
    phone: '+998 93 333-44-55',
    telegram: '@javo_e',
    dob: '2003-01-18',
    passport_info: 'FH5544332',
    topik_level: 'TOPIK 2',
    ielts_score: '5.0',
    education: 'Buxoro Muhandislik Kolleji',
    desired_university: 'Gachon University',
    desired_major: 'Automobile Tech',
    program: 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '5-bosqich: Universitet arizasi topshirildi',
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-209',
    student_code: 'DE-2026-009',
    full_name: 'Diyora Saidova',
    phone: '+998 90 444-55-66',
    telegram: '@diyora_s',
    dob: '2004-02-14',
    passport_info: 'FJ3322110',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    education: 'Toshkent 110-Maktab',
    desired_university: 'Sungkyunkwan University',
    desired_major: 'Economics',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '10-bosqich: Viza tasdiqlandi',
    created_at: new Date(Date.now() - 75 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-210',
    student_code: 'DE-2026-010',
    full_name: 'Boburmirzo Alimov',
    phone: '+998 95 555-66-77',
    telegram: '@bobur_a',
    dob: '2004-07-30',
    passport_info: 'FK9911223',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    education: 'Namangan 3-sonli Litsey',
    desired_university: 'Kyung Hee University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIKSIZ',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '3-bosqich: Universitet tanlash',
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-211',
    student_code: 'DE-2026-011',
    full_name: 'Gulnoza Hasanova',
    phone: '+998 91 666-77-88',
    telegram: '@gulnoza_h',
    dob: '2001-10-10',
    passport_info: 'FL8822334',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    education: 'Toshkent Sharqshunoslik Universiteti',
    desired_university: 'Ewha Womans University',
    desired_major: 'Korean Literature',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '14-bosqich: Aviachipta va Yotoqxona',
    created_at: new Date(Date.now() - 100 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-212',
    student_code: 'DE-2026-012',
    full_name: 'Otabek Sharipov',
    phone: '+998 94 777-88-99',
    telegram: '@otabek_sh',
    dob: '2002-06-25',
    passport_info: 'FM7733445',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Qarshi Agrosanoat Kolleji',
    desired_university: 'Chung-Ang University',
    desired_major: 'Media Communications',
    program: 'KASBIY TA’LIM ELECTRON VIZA',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '7-bosqich: Apostille va Legalizatsiya',
    created_at: new Date(Date.now() - 55 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-213',
    student_code: 'DE-2026-013',
    full_name: 'Zulayho Nodirova',
    phone: '+998 93 888-99-00',
    telegram: '@zulayho_n',
    dob: '2003-03-03',
    passport_info: 'FN6644556',
    topik_level: 'TOPIK 3',
    ielts_score: '5.5',
    education: 'Toshkent Pedagogika Kolleji',
    desired_university: 'Dongguk University',
    desired_major: 'Film & Theatre',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '9-bosqich: Standard Admission Letter keldi',
    created_at: new Date(Date.now() - 65 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-214',
    student_code: 'DE-2026-014',
    full_name: 'Sherzod Mirzayev',
    phone: '+998 90 999-00-11',
    telegram: '@sherzod_m',
    dob: '2004-11-11',
    passport_info: 'FP5555667',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    education: 'Guliston 2-sonli Maktab',
    desired_university: 'Sogang University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIK 1',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '1-bosqich: Konsultatsiya boshlandi',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-215',
    student_code: 'DE-2026-015',
    full_name: 'Kamola Rustamova',
    phone: '+998 99 000-11-22',
    telegram: '@kamola_r',
    dob: '2000-08-19',
    passport_info: 'FR4466778',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    education: 'Pusan Pedagogika Kolleji',
    desired_university: 'Pusan National University',
    desired_major: 'Chemical Engineering',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Completed',
    payment_status: 'To‘liq to‘langan',
    notes: '15-bosqich: Koreyaga uchib bormoqda',
    created_at: new Date(Date.now() - 110 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-216',
    student_code: 'DE-2026-016',
    full_name: 'Farrux Murodov',
    phone: '+998 97 123-99-88',
    telegram: '@farrux_m',
    dob: '2002-05-14',
    passport_info: 'FS3377889',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Navoiy Konchilik Kolleji',
    desired_university: 'Konkuk University',
    desired_major: 'Biological Science',
    program: 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '11-bosqich: KDB Bank 4 oylik shot',
    created_at: new Date(Date.now() - 80 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-217',
    student_code: 'DE-2026-017',
    full_name: 'Sevinch Yuldasheva',
    phone: '+998 91 234-88-77',
    telegram: '@sevinch_y',
    dob: '2003-09-09',
    passport_info: 'FT2288990',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    education: 'Toshkent Dizayn Maktabi',
    desired_university: 'Myongji University',
    desired_major: 'Fashion Design',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '13-bosqich: Tibbiy ko‘rik va Sug‘urta',
    created_at: new Date(Date.now() - 95 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-218',
    student_code: 'DE-2026-018',
    full_name: 'Humoyun Ahmadjonov',
    phone: '+998 94 345-77-66',
    telegram: '@humoyun_a',
    dob: '2004-01-21',
    passport_info: 'FU1199001',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    education: 'Jizzax 5-sonli Maktab',
    desired_university: 'Kyungsung University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIKSIZ',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '2-bosqich: Ta’lim yo‘nalishini tanlash',
    created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-219',
    student_code: 'DE-2026-019',
    full_name: 'Dilfuza Qosimova',
    phone: '+998 93 456-66-55',
    telegram: '@dilfuza_q',
    dob: '2001-05-05',
    passport_info: 'FV0011223',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    education: 'Toshkent Davlat Iqtisodiyot Universiteti',
    desired_university: 'Hankuk University of Foreign Studies',
    desired_major: 'Interpretation & Translation',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '8-bosqich: Viza arizasi tayyor',
    created_at: new Date(Date.now() - 70 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-220',
    student_code: 'DE-2026-020',
    full_name: 'Ulug‘bek Sobirov',
    phone: '+998 90 567-55-44',
    telegram: '@ulugbek_s',
    dob: '2002-10-30',
    passport_info: 'FW9922334',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Urganch Texnikumi',
    desired_university: 'Ajou University',
    desired_major: 'Software Engineering',
    program: 'KASBIY TA’LIM ELECTRON VIZA',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '6-bosqich: Hujjatlar yig‘ilmoqda',
    created_at: new Date(Date.now() - 48 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-221',
    student_code: 'DE-2026-021',
    full_name: 'Nozima Soliyeva',
    phone: '+998 95 678-44-33',
    telegram: '@nozima_s',
    dob: '2003-07-07',
    passport_info: 'FX8833445',
    topik_level: 'TOPIK 3',
    ielts_score: '5.5',
    education: 'Farg‘ona Moliya Kolleji',
    desired_university: 'Yeungnam University',
    desired_major: 'Global Business',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '5-bosqich: Universitet arizasi topshirildi',
    created_at: new Date(Date.now() - 42 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-222',
    student_code: 'DE-2026-022',
    full_name: 'Doniyor Ismoilov',
    phone: '+998 91 789-33-22',
    telegram: '@doniyor_i',
    dob: '2004-03-27',
    passport_info: 'FY7744556',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    education: 'Termiz 1-sonli Maktab',
    desired_university: 'Keimyung University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIK 1',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '3-bosqich: Universitet tanlanmoqda',
    created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-223',
    student_code: 'DE-2026-023',
    full_name: 'Malika Zokirova',
    phone: '+998 99 890-22-11',
    telegram: '@malika_z',
    dob: '2000-02-14',
    passport_info: 'FZ6655667',
    topik_level: 'TOPIK 5',
    ielts_score: '7.0',
    education: 'Toshkent Tibbiyot Akademiyasi',
    desired_university: 'Chonnam National University',
    desired_major: 'Biomedical Science',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Completed',
    payment_status: 'To‘liq to‘langan',
    notes: '16-bosqich: O‘qishni boshladi',
    created_at: new Date(Date.now() - 130 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-224',
    student_code: 'DE-2026-024',
    full_name: 'Abdurahmon Fayzullayev',
    phone: '+998 97 901-11-00',
    telegram: '@abdurahmon_f',
    dob: '2002-11-19',
    passport_info: 'GA5566778',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Kattaqo‘rg‘on Texnikumi',
    desired_university: 'Jeonbuk National University',
    desired_major: 'Mechanical Engineering',
    program: 'KASBIY TA’LIM — TOPIK 2 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '4-bosqich: Mutaxassislik tanlash',
    created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-225',
    student_code: 'DE-2026-025',
    full_name: 'Mohira Latipova',
    phone: '+998 93 012-00-99',
    telegram: '@mohira_l',
    dob: '2003-06-06',
    passport_info: 'GB4477889',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    education: 'Toshkent Mehmonxona Kolleji',
    desired_university: 'Woosong University',
    desired_major: 'SolBridge International Business',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '9-bosqich: Standard Admission Letter berildi',
    created_at: new Date(Date.now() - 62 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-226',
    student_code: 'DE-2026-026',
    full_name: 'Jahongir Qodirov',
    phone: '+998 90 123-99-00',
    telegram: '@jahongir_q',
    dob: '2004-08-08',
    passport_info: 'GC3388990',
    topik_level: 'Yo‘q',
    ielts_score: 'Yo‘q',
    education: 'Chirchiq 8-sonli Maktab',
    desired_university: 'Kyonggi University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIKSIZ',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '1-bosqich: Boshlang‘ich konsultatsiya',
    created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-227',
    student_code: 'DE-2026-027',
    full_name: 'Munira Jalilova',
    phone: '+998 95 234-88-99',
    telegram: '@munira_j',
    dob: '2001-01-15',
    passport_info: 'GD2299001',
    topik_level: 'TOPIK 4',
    ielts_score: '6.5',
    education: 'Toshkent Axborot Texnologiyalari Universiteti',
    desired_university: 'Inha University',
    desired_major: 'Data Science',
    program: 'MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '10-bosqich: Viza tasdiqlandi',
    created_at: new Date(Date.now() - 78 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-228',
    student_code: 'DE-2026-028',
    full_name: 'Sirojiddin Nabiyev',
    phone: '+998 91 345-77-88',
    telegram: '@sirojiddin_n',
    dob: '2002-04-04',
    passport_info: 'GE1100112',
    topik_level: 'TOPIK 2',
    ielts_score: '5.5',
    education: 'Marg‘ilon Texnikol',
    desired_university: 'Tongmyong University',
    desired_major: 'Naval Architecture',
    program: 'KASBIY TA’LIM ELECTRON VIZA',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'Qisman to‘langan',
    notes: '7-bosqich: Apostille va Legalizatsiya',
    created_at: new Date(Date.now() - 52 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-229',
    student_code: 'DE-2026-029',
    full_name: 'Feruza Hamidova',
    phone: '+998 94 456-66-77',
    telegram: '@feruza_h',
    dob: '2003-12-25',
    passport_info: 'GF0011223',
    topik_level: 'TOPIK 3',
    ielts_score: '6.0',
    education: 'Toshkent Yuridik Kolleji',
    desired_university: 'Dong-A University',
    desired_major: 'Law & Politics',
    program: 'BAKALAVR — TOPIK 3 / IELTS 5.5',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘liq to‘langan',
    notes: '12-bosqich: Elchixona suhbati topshirildi',
    created_at: new Date(Date.now() - 88 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's-230',
    student_code: 'DE-2026-030',
    full_name: 'Akmal Karimov',
    phone: '+998 90 567-55-66',
    telegram: '@akmal_k',
    dob: '2004-09-12',
    passport_info: 'GG9922334',
    topik_level: 'TOPIK 1',
    ielts_score: 'Yo‘q',
    education: 'Olmaliq 1-sonli Maktab',
    desired_university: 'Sun Moon University',
    desired_major: 'Koreys Tili',
    program: 'TIL KURSI — TOPIK 1',
    consultant_name: 'Botirali Kholikov',
    contract_status: 'Active',
    payment_status: 'To‘lanmagan',
    notes: '2-bosqich: Ta’lim yo‘nalishini tanlash',
    created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

const SEED_CONTRACTS: Contract[] = SEED_STUDENTS.map((st, i) => {
  const isPaidFull = st.payment_status === 'To‘liq to‘langan';
  const isPartial = st.payment_status === 'Qisman to‘langan';
  const total = st.program.includes('MAGISTRATURA') ? 1200 : st.program.includes('ELECTRON') ? 3000 : 1800;
  const paid = isPaidFull ? total : isPartial ? Math.round(total / 2) : 0;
  return {
    id: `c-30${i + 1}`,
    contract_code: `CN-${st.student_code}`,
    student_id: st.id,
    student_name: st.full_name,
    program: st.program,
    tariff_name: `Standard Paket ($${total})`,
    contract_amount: total,
    currency: 'USD',
    paid_amount: paid,
    remaining_amount: total - paid,
    contract_date: '2026-01-15',
    payment_status: st.payment_status,
    status: st.contract_status,
    notes: `Shartnoma kodi: CN-${st.student_code}`,
    created_at: st.created_at,
  };
});

const SEED_PAYMENTS: Payment[] = SEED_STUDENTS.filter((st) => st.payment_status !== 'To‘lanmagan').map((st, i) => {
  const isPaidFull = st.payment_status === 'To‘liq to‘langan';
  const total = st.program.includes('MAGISTRATURA') ? 1200 : st.program.includes('ELECTRON') ? 3000 : 1800;
  const paid = isPaidFull ? total : Math.round(total / 2);
  return {
    id: `p-40${i + 1}`,
    student_id: st.id,
    student_name: st.full_name,
    contract_id: `c-30${i + 1}`,
    amount: paid,
    currency: 'USD',
    payment_date: new Date(Date.now() - (i + 1) * 86400000).toISOString(),
    payment_method: i % 2 === 0 ? 'Bank O‘tkazmasi' : 'Naqd',
    status: 'To‘liq to‘langan',
    receipt_ref: `PAY-887${100 + i}`,
    notes: 'Kassa qabul to‘lovi',
  };
});

const SEED_LOGS: ActivityLog[] = [
  {
    id: 'log-1',
    user_name: 'Mohichehra Hasanboyeva',
    action: 'Lead Yaratildi',
    entity: 'Leads',
    entity_id: 'l-101',
    new_value: { name: 'Jasur Karimov' },
    created_at: new Date().toISOString(),
  },
];

const SEED_EXPENSES: Expense[] = [
  // 1-Olti Oylik (Mart - Avgust)
  {
    id: 'exp-101',
    title: 'Ofis Oylik Ijarasi (Farg‘ona filiali)',
    amount: 800,
    category: 'Ofis Ijarasi',
    date: '2026-03-05',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Filial ijara to‘lovi o‘tkazildi.',
    created_at: '2026-03-05T10:00:00Z',
  },
  {
    id: 'exp-102',
    title: 'Target Reklama & Targetolog Maoshi',
    amount: 650,
    category: 'Reklama & Marketing',
    date: '2026-04-10',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Instagram va Telegram 1-bosqich target reklama kampaniyasi.',
    created_at: '2026-04-10T14:30:00Z',
  },
  {
    id: 'exp-103',
    title: 'Xodimlar Oylik Maoshi va Bonuslar',
    amount: 1400,
    category: 'Oylik Maoshlar',
    date: '2026-05-01',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Konsultantlar va Call center xodimlari maoshi.',
    created_at: '2026-05-01T09:00:00Z',
  },
  {
    id: 'exp-104',
    title: 'Kommunal, Internet va Elektr energiya',
    amount: 150,
    category: 'Kommunal To‘lovlar',
    date: '2026-06-15',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Uztelecom svet va optik internet to‘lovi.',
    created_at: '2026-06-15T11:20:00Z',
  },
  {
    id: 'exp-105',
    title: 'Seul Universitetlari Viza & Apostil Xarajatlari',
    amount: 950,
    category: 'Transport & Viza',
    date: '2026-07-20',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Talabalar hujjatlarini elchixona apostil va tarjimasi.',
    created_at: '2026-07-20T16:00:00Z',
  },
  {
    id: 'exp-106',
    title: 'A4 Qog‘oz va Ofis Kantselyariya Buyumlari',
    amount: 90,
    category: 'Kantselyariya',
    date: '2026-08-05',
    period: 'PERIOD_1_MAR_AUG',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Shartnomalar bosib chiqarish uchun kantselyariya.',
    created_at: '2026-08-05T12:00:00Z',
  },

  // 2-Olti Oylik (Sentabr - Fevral)
  {
    id: 'exp-201',
    title: 'Ofis Ijarasi va Ta’mirlash Xarajatlari',
    amount: 850,
    category: 'Ofis Ijarasi',
    date: '2026-09-02',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Kuzgi mavsum ijara to‘lovi.',
    created_at: '2026-09-02T10:00:00Z',
  },
  {
    id: 'exp-202',
    title: 'Toshkent va Farg‘ona SMM Banner Reklamasi',
    amount: 720,
    category: 'Reklama & Marketing',
    date: '2026-10-12',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Koreya universitetlari qabul bannerlari.',
    created_at: '2026-10-12T15:00:00Z',
  },
  {
    id: 'exp-203',
    title: 'Jamoa Maoshi va Yillik Bonuslar',
    amount: 1550,
    category: 'Oylik Maoshlar',
    date: '2026-11-05',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Kuzgi qabul yakunlari bo‘yicha bonuslar.',
    created_at: '2026-11-05T11:00:00Z',
  },
  {
    id: 'exp-204',
    title: 'Toshkent Elchixona Safar Xarajatlari',
    amount: 320,
    category: 'Transport & Viza',
    date: '2026-12-18',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Talabalar viza hujjatlarini elchixonaga topshirish safari.',
    created_at: '2026-12-18T14:00:00Z',
  },
  {
    id: 'exp-205',
    title: 'Yangi Yil Aksiyasi va Promo Bukletlar',
    amount: 400,
    category: 'Reklama & Marketing',
    date: '2027-01-10',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Kholikov Botirali (Bosh Rahbar)',
    notes: 'Yanvar aksiyasi flayer va taklifnomalari.',
    created_at: '2027-01-10T13:00:00Z',
  },
  {
    id: 'exp-206',
    title: 'Elektr, Gaz va Ofis Kommunal To‘lovlar',
    amount: 180,
    category: 'Kommunal To‘lovlar',
    date: '2027-02-15',
    period: 'PERIOD_2_SEP_FEB',
    logged_by: 'Donyor Qodirov (Rahbar)',
    notes: 'Qishki mavsum kommunal harajatlari.',
    created_at: '2027-02-15T10:00:00Z',
  },
];

interface CentralDataContextType {
  employees: EmployeeRecord[];
  leads: Lead[];
  students: Student[];
  contracts: Contract[];
  payments: Payment[];
  logs: ActivityLog[];
  tariffRequests: TariffChangeRequest[];
  universities: University[];
  consultants: Consultant[];
  followUps: FollowUp[];
  expenses: Expense[];
  salesScripts: SalesScript[];
  quizQuestions: QuizQuestion[];
  loading: boolean;
  saveEmployee: (empData: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }) => void;
  deleteEmployee: (id: string) => void;
  addLead: (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>, actorName?: string) => Promise<Lead>;
  updateLeadStatus: (leadId: string, newStatus: LeadStatus, actorName?: string) => Promise<void>;
  updateLead: (id: string, updates: Partial<Lead>, actorName?: string) => Promise<void>;
  deleteLead: (id: string, actorName?: string) => Promise<void>;
  convertLeadToStudent: (
    leadId: string,
    actorName?: string,
    customUsername?: string,
    customPassword?: string,
    customContractAmount?: number
  ) => Promise<Student | null>;
  getStudentRoadmap: (studentId: string) => RoadmapStage[];
  updateRoadmapStage: (studentId: string, stageNumber: number, newStatus: RoadmapStage['status'], percentage: number, actorName?: string) => void;
  getStudentDocuments: (studentId: string) => DocumentItem[];
  updateDocumentStatus: (studentId: string, docType: string, newStatus: DocumentItem['status'], notes?: string, actorName?: string, fileName?: string) => void;
  addPayment: (paymentData: Omit<Payment, 'id'>, actorName?: string) => void;
  addFollowUp: (followUp: Omit<FollowUp, 'id' | 'created_at'>) => Promise<FollowUp>;
  updateFollowUp: (id: string, updates: Partial<FollowUp>) => Promise<void>;
  deleteFollowUp: (id: string) => Promise<void>;
  addExpense: (expenseData: Omit<Expense, 'id' | 'created_at'>) => void;
  updateExpense: (id: string, updatedData: Partial<Expense>, actorName?: string) => void;
  deleteExpense: (id: string) => void;
  addSalesScript: (scriptData: Omit<SalesScript, 'id'>, actorName?: string) => void;
  addQuizQuestion: (questionData: Omit<QuizQuestion, 'id'>, actorName?: string) => void;
  submitTariffChangeRequest: (studentId: string, studentName: string, oldPackage: string, newPackage: string, newPriceDisplay: string, numericPrice: number, reason?: string) => void;
  approveTariffChangeRequest: (requestId: string, reviewerName?: string) => void;
  rejectTariffChangeRequest: (requestId: string, reviewerName?: string) => void;
  updateStudent: (updatedStudent: Student, actorName?: string) => Promise<void>;
  logActivity: (userName: string, action: string, entity: string, entityId?: string, prev?: any, next?: any) => void;
}

const CentralDataContext = createContext<CentralDataContextType | undefined>(undefined);

export const CentralDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addNotification } = useNotifications();

  const [employees, setEmployees] = useState<EmployeeRecord[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_employees');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SEED_EMPLOYEES;
    } catch {
      return SEED_EMPLOYEES;
    }
  });

  const [leads, setLeads] = useState<Lead[]>(SEED_LEADS);

  useEffect(() => {
    try {
      localStorage.removeItem('dongeun_leads');
    } catch {}
  }, []);

  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_students');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 30) return parsed;
      }
      return SEED_STUDENTS;
    } catch {
      return SEED_STUDENTS;
    }
  });

  const [contracts, setContracts] = useState<Contract[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_contracts');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 30) return parsed;
      }
      return SEED_CONTRACTS;
    } catch {
      return SEED_CONTRACTS;
    }
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_payments');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SEED_PAYMENTS;
    } catch {
      return SEED_PAYMENTS;
    }
  });

  const [logs, setLogs] = useState<ActivityLog[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_logs');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SEED_LOGS;
    } catch {
      return SEED_LOGS;
    }
  });

  const [tariffRequests, setTariffRequests] = useState<TariffChangeRequest[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_tariff_requests');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  const [roadmaps, setRoadmaps] = useState<Record<string, RoadmapStage[]>>(() => {
    try {
      const saved = localStorage.getItem('dongeun_roadmaps');
      if (saved && (saved.includes('Step 1') || saved.includes('"stage_name":"1"'))) {
        localStorage.removeItem('dongeun_roadmaps');
        return {};
      }
      return saved && saved !== 'undefined' ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [documents, setDocuments] = useState<Record<string, DocumentItem[]>>(() => {
    try {
      const saved = localStorage.getItem('dongeun_documents');
      if (saved && (saved.includes('Passport photo') || saved.includes('"Passport"') || saved.includes('10 Hujjat'))) {
        localStorage.removeItem('dongeun_documents');
        return {};
      }
      return saved && saved !== 'undefined' ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [universities, setUniversities] = useState<University[]>(() => DONG_EUN_UNIVERSITIES as any);
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_followups');
      return saved && saved !== 'undefined' ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_expenses');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SEED_EXPENSES;
    } catch {
      return SEED_EXPENSES;
    }
  });

  const [salesScripts, setSalesScripts] = useState<SalesScript[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_sales_scripts');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return SALES_SCRIPTS_DATA;
    } catch {
      return SALES_SCRIPTS_DATA;
    }
  });

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_quiz_questions');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return QUIZ_QUESTIONS_DATA;
    } catch {
      return QUIZ_QUESTIONS_DATA;
    }
  });

  const [loading, setLoading] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('dongeun_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('dongeun_sales_scripts', JSON.stringify(salesScripts));
  }, [salesScripts]);

  useEffect(() => {
    localStorage.setItem('dongeun_quiz_questions', JSON.stringify(quizQuestions));
  }, [quizQuestions]);
  useEffect(() => {
    localStorage.setItem('dongeun_employees', JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem('dongeun_leads', JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem('dongeun_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('dongeun_contracts', JSON.stringify(contracts));
  }, [contracts]);

  useEffect(() => {
    localStorage.setItem('dongeun_payments', JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem('dongeun_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('dongeun_tariff_requests', JSON.stringify(tariffRequests));
  }, [tariffRequests]);

  useEffect(() => {
    localStorage.setItem('dongeun_roadmaps', JSON.stringify(roadmaps));
  }, [roadmaps]);

  useEffect(() => {
    localStorage.setItem('dongeun_documents', JSON.stringify(documents));
  }, [documents]);

  // Realtime Broadcast Channel & Window Storage Event Listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      try {
        if (e.key === 'dongeun_employees' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setEmployees(parsed);
        }
        if (e.key === 'dongeun_tariff_requests' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTariffRequests(parsed);
        }
        if (e.key === 'dongeun_roadmaps' && e.newValue) {
          setRoadmaps(JSON.parse(e.newValue));
        }
        if (e.key === 'dongeun_documents' && e.newValue) {
          setDocuments(JSON.parse(e.newValue));
        }
        if (e.key === 'dongeun_payments' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setPayments(parsed);
        }
        if (e.key === 'dongeun_contracts' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setContracts(parsed);
        }
        if (e.key === 'dongeun_students' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setStudents(parsed);
        }
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const logActivity = async (userName: string, action: string, entity: string, entityId?: string, prev?: any, next?: any) => {
    let newLog: ActivityLog = {
      id: 'log_' + Date.now(),
      user_name: userName,
      action,
      entity,
      entity_id: entityId,
      prev_value: prev,
      new_value: next,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          user_name: userName,
          action,
          entity,
          entity_id: entityId ? String(entityId) : null,
          prev_value: prev ? prev : null,
          new_value: next ? next : null,
        };
        const { data, error } = await supabase.from('activity_logs').insert([dbPayload]).select();
        if (error) {
          console.error('[Supabase ERROR] Activity log insert failed:', error);
        } else if (data && data.length > 0) {
          newLog = data[0] as ActivityLog;
        }
      } catch (err) {
        console.error('[Supabase Exception] Activity log insert exception:', err);
      }
    }

    setLogs((prevLogs) => [newLog, ...(Array.isArray(prevLogs) ? prevLogs.filter((l) => l.id !== newLog.id) : [])]);
  };

  // Save Employee with Automatic Cascading Updates Across All CRM Modules
  const saveEmployee = (empData: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }) => {
    let oldEmp: EmployeeRecord | undefined;
    if (empData.id) {
      oldEmp = employees.find((e) => e.id === empData.id);
    }

    const newEmpId = empData.id || 'emp_' + Date.now();
    const updatedEmpRecord: EmployeeRecord = {
      ...empData,
      id: newEmpId,
      created_at: oldEmp ? oldEmp.created_at : new Date().toISOString(),
    };

    // Update employees state
    setEmployees((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      if (empData.id) {
        return safe.map((e) => (e.id === empData.id ? updatedEmpRecord : e));
      }
      return [updatedEmpRecord, ...safe];
    });

    // CASCADING UPDATE: If full_name or role changed, propagate across all CRM modules!
    const oldName = oldEmp ? oldEmp.full_name : '';
    const newName = empData.full_name;

    if (newName && (oldName !== newName || empData.id)) {
      // 1. Update Leads responsible_name
      setLeads((prev) =>
        (Array.isArray(prev) ? prev : []).map((l) => {
          if (
            l.responsible_name === oldName ||
            (oldName && l.responsible_name?.includes(oldName)) ||
            (empData.role === 'CALL_CENTER' && (l.responsible_name === 'Malika Odilova' || l.responsible_name === 'Operator'))
          ) {
            return { ...l, responsible_name: newName };
          }
          return l;
        })
      );

      // 2. Update Students consultant_name
      setStudents((prev) =>
        (Array.isArray(prev) ? prev : []).map((s) => {
          if (
            s.consultant_name === oldName ||
            (oldName && s.consultant_name?.includes(oldName)) ||
            (empData.role === 'CONSULTANT' && (s.consultant_name === 'Sardor Rahimov' || s.consultant_name === 'Konsultant'))
          ) {
            return { ...s, consultant_name: newName };
          }
          return s;
        })
      );

      // 3. Update Groups consultant_name in localStorage
      try {
        const savedGroups = localStorage.getItem('dongeun_groups');
        if (savedGroups && savedGroups !== 'undefined') {
          const parsedGroups = JSON.parse(savedGroups);
          if (Array.isArray(parsedGroups)) {
            const updatedGroups = parsedGroups.map((g: any) => {
              if (
                g.consultant_name === oldName ||
                (oldName && g.consultant_name?.includes(oldName)) ||
                (empData.role === 'CONSULTANT' && g.consultant_name === 'Sardor Rahimov') ||
                (empData.role === 'CALL_CENTER' && g.consultant_name === 'Malika Odilova')
              ) {
                return { ...g, consultant_name: newName };
              }
              return g;
            });
            localStorage.setItem('dongeun_groups', JSON.stringify(updatedGroups));
          }
        }
      } catch {}

      // 4. Update Logs user_name
      setLogs((prev) =>
        (Array.isArray(prev) ? prev : []).map((log) => {
          if (log.user_name === oldName || (oldName && log.user_name?.includes(oldName))) {
            return { ...log, user_name: newName };
          }
          return log;
        })
      );

      // 5. Update Auth user if logged in user matches this employee
      try {
        const savedAuth = localStorage.getItem('dongeun_auth_user');
        if (savedAuth && savedAuth !== 'undefined') {
          const parsedAuth = JSON.parse(savedAuth);
          if (
            parsedAuth &&
            (parsedAuth.username === empData.username ||
              (oldEmp && parsedAuth.username === oldEmp.username) ||
              (oldName && parsedAuth.full_name === oldName) ||
              parsedAuth.role === empData.role)
          ) {
            const updatedAuth = {
              ...parsedAuth,
              full_name: newName,
              role: empData.role,
              phone: empData.phone,
              email: empData.email,
            };
            localStorage.setItem('dongeun_auth_user', JSON.stringify(updatedAuth));
            window.dispatchEvent(new Event('dongeun_user_updated'));
          }
        }
      } catch {}
    }

    logActivity(
      'Admin',
      oldEmp ? `Xodim Ma'lumotlari Yangilandi: ${empData.full_name}` : `Yangi Xodim Yaratildi: ${empData.full_name}`,
      'Employees',
      newEmpId,
      oldEmp,
      updatedEmpRecord
    );
  };

  const deleteEmployee = (id: string) => {
    const emp = employees.find((e) => e.id === id);
    setEmployees((prev) => (Array.isArray(prev) ? prev : []).filter((e) => e.id !== id));
    if (emp) {
      logActivity('Admin', `Xodim O'chirildi: ${emp.full_name}`, 'Employees', id, emp, null);
    }
  };

  // Supabase Initial Fetch & Realtime Synchronization Listener
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    const fetchInitialDataFromSupabase = async () => {
      // 0. Check authenticated session before sending protected SELECT requests
      try {
        let { data: sessionData } = await supabase.auth.getSession();
        let session = sessionData?.session;

        // Auto-restore session for CRM user if session is missing on page load
        if (!session || !session.access_token) {
          const savedAuth = localStorage.getItem('dongeun_auth_user');
          if (savedAuth && savedAuth !== 'undefined') {
            try {
              const parsedAuth = JSON.parse(savedAuth);
              if (parsedAuth?.username || parsedAuth?.email) {
                const authEmail = parsedAuth.email || `${parsedAuth.username}@dongeun.uz`;
                const passCandidates = [
                  parsedAuth.password,
                  parsedAuth?.username === 'callcenter' ? 'callcenter123' : null,
                  parsedAuth?.username === 'konsultant' ? 'konsultant123' : null,
                  parsedAuth?.username === 'rahbar' ? 'rahbar123' : null,
                  parsedAuth?.username === 'admin' ? 'admin123' : null,
                  'boshrahbar123',
                  'callcenter123',
                  'konsultant123',
                  'rahbar123'
                ].filter(Boolean) as string[];

                for (const authPass of passCandidates) {
                  let { data: authData } = await supabase.auth.signInWithPassword({
                    email: authEmail,
                    password: authPass,
                  });
                  if (authData?.session) {
                    session = authData.session;
                    break;
                  }
                }
              }
            } catch {}
          }
        }

        console.log('[AUTH CHECK]', {
          hasSession: !!session,
          userId: session?.user?.id,
          accessTokenExists: !!session?.access_token
        });
      } catch (authChkErr) {
        console.warn('[AUTH CHECK ERROR]:', authChkErr);
      }

      setLoading(true);
      try {
        // 1. Fetch Leads from Supabase PostgreSQL
        const { data: dbLeads, error: leadsErr } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
        if (leadsErr) {
          console.error('[Supabase Sync ERROR] Fetching leads failed:', leadsErr);
          setLeads((prev) => (prev && prev.length > 0 ? prev : SEED_LEADS));
        } else if (dbLeads) {
          const dbIds = new Set(dbLeads.map((l: any) => l.id));
          const missingSeeds = SEED_LEADS.filter((s) => !dbIds.has(s.id));
          const merged = [...dbLeads, ...missingSeeds] as Lead[];
          console.log(`[Supabase Sync SUCCESS] Loaded ${merged.length} leads (${dbLeads.length} from DB + ${missingSeeds.length} seeds).`);
          setLeads(merged.length > 0 ? merged : SEED_LEADS);
        }

        // 2. Fetch Students
        const { data: dbStudents, error: stErr } = await supabase.from('students').select('*').order('created_at', { ascending: false });
        if (stErr) {
          console.error('[Supabase Sync ERROR] Fetching students failed:', stErr);
        } else if (dbStudents) {
          setStudents(dbStudents as Student[]);
        }

        // 3. Fetch Contracts
        const { data: dbContracts, error: cErr } = await supabase.from('contracts').select('*').order('created_at', { ascending: false });
        if (cErr) {
          console.error('[Supabase Sync ERROR] Fetching contracts failed:', cErr);
        } else if (dbContracts) {
          setContracts(dbContracts as Contract[]);
        }

        // 4. Fetch Payments
        const { data: dbPayments, error: pErr } = await supabase.from('payments').select('*').order('created_at', { ascending: false });
        if (pErr) {
          console.error('[Supabase Sync ERROR] Fetching payments failed:', pErr);
        } else if (dbPayments) {
          setPayments(dbPayments as Payment[]);
        }

        // 5. Fetch Activity Logs
        const { data: dbLogs, error: logErr } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false });
        if (logErr) {
          console.error('[Supabase Sync ERROR] Fetching activity_logs failed:', logErr);
        } else if (dbLogs && dbLogs.length > 0) {
          setLogs(dbLogs as ActivityLog[]);
        }

        // 6. Fetch Follow-Ups (Merge with local backup for 100% data retention)
        const localBackupRaw = localStorage.getItem('dongeun_follow_ups_backup');
        let localBackup: FollowUp[] = [];
        try {
          if (localBackupRaw) localBackup = JSON.parse(localBackupRaw);
        } catch (e) {}

        const { data: dbFollowUps, error: fuErr } = await supabase.from('follow_ups').select('*').order('created_at', { ascending: false });
        if (fuErr) {
          console.error('[Supabase Sync ERROR] Fetching follow_ups failed:', fuErr);
          if (localBackup.length > 0) setFollowUps(localBackup);
        } else if (dbFollowUps) {
          const dbIds = new Set(dbFollowUps.map((f: any) => f.id));
          const unsyncedLocal = localBackup.filter((f) => !dbIds.has(f.id));
          const merged = [...dbFollowUps, ...unsyncedLocal] as FollowUp[];
          setFollowUps(merged);
          localStorage.setItem('dongeun_follow_ups_backup', JSON.stringify(merged));
        } else if (localBackup.length > 0) {
          setFollowUps(localBackup);
        }

        // 7. Audit & Update Consultant record (Sardor Rahimov -> Botirali Kholikov) specifically in public.consultants
        try {
          const { error: cUpErr } = await supabase
            .from('consultants')
            .update({ full_name: 'Botirali Kholikov' })
            .eq('full_name', 'Sardor Rahimov');
          if (cUpErr) console.warn('[Supabase Warning] Consultant update warning:', cUpErr);
        } catch (e) {}

        const { data: dbCons, error: consErr } = await supabase.from('consultants').select('*');
        if (consErr) {
          console.error('[Supabase Sync ERROR] Fetching consultants failed:', consErr);
        } else if (dbCons && dbCons.length > 0) {
          setConsultants(dbCons as Consultant[]);
        }

        // 8. Fetch Universities (Seed if empty)
        const { data: dbUni, error: uniErr } = await supabase.from('universities').select('*');
        if (uniErr) {
          console.error('[Supabase Sync ERROR] Fetching universities failed:', uniErr);
        } else if (dbUni && dbUni.length > 0) {
          setUniversities(dbUni as University[]);
        } else {
          // Seed frontend universities dataset into public.universities
          const seedPayload = DONG_EUN_UNIVERSITIES.map((u) => ({
            name: u.name,
            korean_name: u.koreanName || null,
            location: u.location,
            category: u.category,
            tuition_display: u.tuitionDisplay,
            application_fee_display: u.applicationFeeDisplay,
            age_limit_display: u.ageLimitDisplay,
            dormitory_info: u.dormitoryInfo,
            majors: u.majors || [],
            requirements: u.requirements || [],
          }));
          const { data: seeded, error: seedErr } = await supabase.from('universities').insert(seedPayload).select();
          if (!seedErr && seeded) {
            setUniversities(seeded as University[]);
          }
        }

        // 9. Fetch Consulting Progress (16-Stage Roadmap) for Multi-Device (Phone <-> PC) Sync
        const { data: dbProgress, error: progErr } = await supabase.from('consulting_progress').select('*');
        if (progErr) {
          console.error('[Supabase Sync ERROR] Fetching consulting_progress failed:', progErr);
        } else if (dbProgress && dbProgress.length > 0) {
          const grouped: Record<string, RoadmapStage[]> = {};
          dbProgress.forEach((row: any) => {
            if (!grouped[row.student_id]) grouped[row.student_id] = [];
            grouped[row.student_id].push({
              id: row.id || `rm_${row.student_id}_${row.stage_number}`,
              student_id: row.student_id,
              stage_number: Number(row.stage_number),
              stage_name: row.stage_name || `Bosqich ${row.stage_number}`,
              status: row.status,
              percentage: Number(row.percentage || 0),
              updated_at: row.updated_at || new Date().toISOString(),
            });
          });

          setRoadmaps((prev) => {
            const next = { ...prev };
            Object.keys(grouped).forEach((sId) => {
              const stages = grouped[sId];
              stages.sort((a, b) => a.stage_number - b.stage_number);

              const full16 = OFFICIAL_ROADMAP_STAGES.map((stageName, idx) => {
                const stageNum = idx + 1;
                const match = stages.find((st) => st.stage_number === stageNum);
                if (match) return match;
                return {
                  id: `rm_${sId}_${stageNum}`,
                  student_id: sId,
                  stage_number: stageNum,
                  stage_name: stageName,
                  status: 'Boshlanmagan' as StageStatus,
                  percentage: 0,
                  updated_at: new Date().toISOString(),
                };
              });
              next[sId] = full16;
            });
            return next;
          });
        }
      } catch (err) {
        console.error('[Supabase Sync Exception] Initial load failed:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialDataFromSupabase();

    // 10. Realtime Subscriptions for PostgreSQL tables
    const channel = supabase
      .channel('public-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, (payload: RealtimePostgresChangesPayload<Lead>) => {
        if (payload.eventType === 'INSERT') {
          const newLead = payload.new as Lead;
          setLeads((prev) => [newLead, ...(Array.isArray(prev) ? prev.filter((l) => l.id !== newLead.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedLead = payload.new as Lead;
          setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === updatedLead.id ? updatedLead : l)));
        } else if (payload.eventType === 'DELETE') {
          const deletedId = (payload.old as Lead).id;
          setLeads((prev) => (Array.isArray(prev) ? prev : []).filter((l) => l.id !== deletedId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, (payload: RealtimePostgresChangesPayload<Student>) => {
        if (payload.eventType === 'INSERT') {
          const newStudent = payload.new as Student;
          setStudents((prev) => [newStudent, ...(Array.isArray(prev) ? prev.filter((s) => s.id !== newStudent.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedStudent = payload.new as Student;
          setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contracts' }, (payload: RealtimePostgresChangesPayload<Contract>) => {
        if (payload.eventType === 'INSERT') {
          const newContract = payload.new as Contract;
          setContracts((prev) => [newContract, ...(Array.isArray(prev) ? prev.filter((c) => c.id !== newContract.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedContract = payload.new as Contract;
          setContracts((prev) => (Array.isArray(prev) ? prev : []).map((c) => (c.id === updatedContract.id ? updatedContract : c)));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, (payload: RealtimePostgresChangesPayload<Payment>) => {
        if (payload.eventType === 'INSERT') {
          const newPayment = payload.new as Payment;
          setPayments((prev) => [newPayment, ...(Array.isArray(prev) ? prev.filter((p) => p.id !== newPayment.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedPayment = payload.new as Payment;
          setPayments((prev) => (Array.isArray(prev) ? prev : []).map((p) => (p.id === updatedPayment.id ? updatedPayment : p)));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follow_ups' }, (payload: RealtimePostgresChangesPayload<FollowUp>) => {
        if (payload.eventType === 'INSERT') {
          const newFu = payload.new as FollowUp;
          setFollowUps((prev) => [newFu, ...(Array.isArray(prev) ? prev.filter((f) => f.id !== newFu.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedFu = payload.new as FollowUp;
          setFollowUps((prev) => (Array.isArray(prev) ? prev : []).map((f) => (f.id === updatedFu.id ? updatedFu : f)));
        } else if (payload.eventType === 'DELETE') {
          const delId = (payload.old as FollowUp).id;
          setFollowUps((prev) => (Array.isArray(prev) ? prev : []).filter((f) => f.id !== delId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consulting_progress' }, (payload: RealtimePostgresChangesPayload<any>) => {
        const row = payload.new as any;
        if (row && row.student_id) {
          const sId = row.student_id;
          const stageNum = Number(row.stage_number);
          setRoadmaps((prev) => {
            const current = prev[sId] || [];
            const updated = current.map((st) =>
              st.stage_number === stageNum
                ? { ...st, status: row.status, percentage: Number(row.percentage || 0), updated_at: row.updated_at }
                : st
            );
            return { ...prev, [sId]: updated };
          });
        }
      })
      .subscribe();

    // 10. Window Focus & Background Silent Polling for Instant Multi-Device (Mobile <-> Desktop) Sync
    const handleFocus = () => {
      fetchInitialDataFromSupabase();
    };

    window.addEventListener('focus', handleFocus);
    const syncInterval = setInterval(fetchInitialDataFromSupabase, 3000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(syncInterval);
      supabase.removeChannel(channel);
    };
  }, []);

  const addLead = async (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>, actorName: string = 'Operator'): Promise<Lead> => {
    const VALID_LEAD_SOURCES = ['Call Center', 'Instagram', 'Telegram', 'Tavsiya', 'Website', 'Boshqa', 'Other', 'Referral', 'Friend', 'Acquaintance', 'Banner', 'Unknown'];
    const sanitizedLeadSource = leadData.lead_source && VALID_LEAD_SOURCES.includes(leadData.lead_source) ? leadData.lead_source : 'Website';

    // 1. Prepare sanitized DB payload
    const dbPayload: any = {
      first_name: leadData.first_name,
      last_name: leadData.last_name,
      phone: leadData.phone,
      telegram: leadData.telegram || null,
      dob: leadData.dob || null,
      interested_program: leadData.interested_program,
      topik_level: leadData.topik_level || 'Yo‘q',
      ielts_score: leadData.ielts_score || 'Yo‘q',
      desired_university: leadData.desired_university || null,
      desired_major: leadData.desired_major || null,
      lead_source: sanitizedLeadSource,
      status: leadData.status || 'Yangi Murojaat',
      responsible_name: leadData.responsible_name || actorName,
      notes: leadData.notes || null,
    };

    let createdRecord: Lead = {
      ...leadData,
      id: 'l_' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      console.log('[LEAD INSERT PAYLOAD]', dbPayload);
      console.log('[LEAD SOURCE]', dbPayload.lead_source);
      console.log('[Supabase Sync] Executing INSERT into public.leads...', dbPayload);
      let dbInsertError: any = null;

      try {
        // Attempt insert with .select() for authenticated users
        const { data, error } = await supabase.from('leads').insert([dbPayload]).select();
        if (error) {
          console.warn('[Supabase Sync Warning] .select() failed on insert (likely RLS SELECT restriction for anon user). Retrying pure insert without .select()...', error);
          // Retry pure insert without .select() for anonymous users (satisfies anon INSERT policy without requiring SELECT permission)
          const { error: insertOnlyErr } = await supabase.from('leads').insert([dbPayload]);
          if (insertOnlyErr) {
            dbInsertError = insertOnlyErr;
          } else {
            console.log('[Supabase Sync SUCCESS] Pure INSERT into public.leads completed successfully for anonymous user.');
          }
        } else if (data && data.length > 0) {
          console.log('[Supabase Sync SUCCESS] Lead created in Supabase PostgreSQL:', data[0]);
          createdRecord = data[0] as Lead;
        }
      } catch (err: any) {
        dbInsertError = err;
      }

      if (dbInsertError) {
        console.error('[Supabase Sync ERROR] Failed to insert lead into public.leads:', dbInsertError);
        throw new Error(dbInsertError.message || dbInsertError.details || 'Supabase lead insert failed');
      }
    }

    setLeads((prev) => [createdRecord, ...(Array.isArray(prev) ? prev.filter((l) => l.id !== createdRecord.id) : [])]);
    
    try {
      logActivity(actorName, 'Yangi Lead Yaratildi', 'Leads', createdRecord.id, null, createdRecord);
    } catch {}

    try {
      addNotification({
        target_role: 'CALL_CENTER',
        title: 'Yangi Lead Qabul Qilindi',
        message: `${createdRecord.first_name} ${createdRecord.last_name} (${createdRecord.lead_source}) CRM tizimiga qo‘shildi.`,
        type: 'info',
      });
    } catch {}

    return createdRecord;
  };

  const updateLeadStatus = async (leadId: string, newStatus: LeadStatus, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    const updated = { ...target, status: newStatus, updated_at: new Date().toISOString() };
    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? updated : l)));
    logActivity(actorName, 'Status O‘zgartirildi', 'Leads', leadId, target.status, newStatus);

    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('leads')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', leadId);
      if (error) {
        console.error('[Supabase Sync ERROR] Failed to update lead status:', error);
        alert(`Supabase status yangilashda xatolik: ${error.message}`);
      }
    }
  };

  const updateLead = async (leadId: string, updatedData: Partial<Lead>, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    const updated = { ...target, ...updatedData, updated_at: new Date().toISOString() };
    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? updated : l)));
    logActivity(actorName, `Lid Ma'lumotlari Tahrirlandi: ${updated.first_name} ${updated.last_name}`, 'Leads', leadId, target, updated);

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('leads')
          .update({
            first_name: updated.first_name,
            last_name: updated.last_name,
            phone: updated.phone,
            telegram: updated.telegram || null,
            dob: updated.dob || null,
            interested_program: updated.interested_program,
            topik_level: updated.topik_level,
            ielts_score: updated.ielts_score,
            desired_university: updated.desired_university || null,
            desired_major: updated.desired_major || null,
            lead_source: updated.lead_source,
            status: updated.status,
            notes: updated.notes || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', leadId);
        if (error) console.error('[Supabase Sync ERROR] Failed to update lead:', error);
      } catch (err) {
        console.error('Lead update exception:', err);
      }
    }
  };

  const deleteLead = async (leadId: string, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    setLeads((prev) => (Array.isArray(prev) ? prev : []).filter((l) => l.id !== leadId));
    logActivity(actorName, `Lid O‘chirildi: ${target.first_name} ${target.last_name}`, 'Leads', leadId, target, null);

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase.from('leads').delete().eq('id', leadId);
        if (error) console.error('[Supabase Sync ERROR] Failed to delete lead:', error);
      } catch (err) {
        console.error('Lead delete exception:', err);
      }
    }
  };

  const convertLeadToStudent = async (
    leadId: string,
    actorName: string = 'Call Center / Rahbar',
    customUsername?: string,
    customPassword?: string,
    customContractAmount?: number
  ) => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const safeStudents = Array.isArray(students) ? students : [];

    const lead = safeLeads.find((l) => l.id === leadId);
    if (!lead) return null;

    const leadDigits = (lead.phone || '').replace(/\D/g, '');
    const existing = safeStudents.find((s) => {
      const sDigits = (s.phone || '').replace(/\D/g, '');
      return s.lead_id === leadId || (leadDigits.length > 5 && sDigits === leadDigits);
    });

    if (existing) {
      const username = customUsername || `${lead.first_name.toLowerCase()}_${lead.last_name.toLowerCase()}`;
      const password = customPassword || 'talaba123';
      const updatedNotes = `Login: ${username} | Parol: ${password}`;

      const updatedExisting = {
        ...existing,
        notes: updatedNotes,
        updated_at: new Date().toISOString(),
      };

      setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === existing.id ? updatedExisting : s)));
      setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? { ...l, status: 'Talabaga Aylantirildi' } : l)));

      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase
            .from('students')
            .update({ notes: updatedNotes, updated_at: new Date().toISOString() })
            .eq('id', existing.id);
          await supabase
            .from('leads')
            .update({ status: 'Talabaga Aylantirildi', updated_at: new Date().toISOString() })
            .eq('id', leadId);
        } catch (e) {
          console.warn('Supabase update on existing student exception:', e);
        }
      }

      alert(`Ushbu klient allaqachon talabalar bazasida mavjud (ID: ${existing.student_code}). Yangi login (${username}) va paroli muvaffaqiyatli yangilandi!`);
      return updatedExisting;
    }

    const studentCode = `DE-2026-${String(safeStudents.length + 1).padStart(3, '0')}`;
    const username = customUsername || `${lead.first_name.toLowerCase()}_${lead.last_name.toLowerCase()}`;
    const password = customPassword || 'talaba123';

    let newStudent: Student = {
      id: 's_' + Date.now(),
      student_code: studentCode,
      lead_id: lead.id,
      full_name: `${lead.first_name} ${lead.last_name}`,
      phone: lead.phone,
      telegram: lead.telegram,
      dob: lead.dob,
      topik_level: lead.topik_level,
      ielts_score: lead.ielts_score,
      desired_university: lead.desired_university,
      desired_major: lead.desired_major,
      program: lead.interested_program,
      consultant_name: 'Botirali Kholikov',
      contract_status: 'Active',
      payment_status: 'To‘lanmagan',
      notes: `Login: ${username} | Parol: ${password}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      // 1. Update lead status in Supabase
      const { error: leadErr } = await supabase
        .from('leads')
        .update({ status: 'Talabaga Aylantirildi', updated_at: new Date().toISOString() })
        .eq('id', leadId);
      if (leadErr) console.error('[Supabase Sync ERROR] Lead status update failed:', leadErr);

      // 2. Insert student in Supabase
      const studentPayload: any = {
        student_code: studentCode,
        full_name: `${lead.first_name} ${lead.last_name}`,
        phone: lead.phone,
        telegram: lead.telegram || null,
        dob: lead.dob || null,
        topik_level: lead.topik_level || 'Yo‘q',
        ielts_score: lead.ielts_score || 'Yo‘q',
        desired_university: lead.desired_university || null,
        desired_major: lead.desired_major || null,
        program: lead.interested_program,
        contract_status: 'Active',
        payment_status: 'To‘lanmagan',
        notes: `Login: ${username} | Parol: ${password}`,
      };

      const { data: stData, error: stErr } = await supabase.from('students').insert([studentPayload]).select();
      if (stErr) {
        console.error('[Supabase Sync ERROR] Failed to insert student into public.students:', stErr);
        alert(`Supabase talaba saqlashda xatolik: ${stErr.message}`);
      } else if (stData && stData.length > 0) {
        newStudent = stData[0] as Student;
      }
    }

    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? { ...l, status: 'Talabaga Aylantirildi' } : l)));
    setStudents((prev) => [newStudent, ...(Array.isArray(prev) ? prev.filter((s) => s.id !== newStudent.id) : [])]);

    const programUpper = (newStudent.program || '').toUpperCase();
    const calculatedAmount =
      customContractAmount && customContractAmount > 0
        ? customContractAmount
        : programUpper.includes('BAKALAVR')
        ? 1200
        : programUpper.includes('TIL KURSI')
        ? 1200
        : programUpper.includes('ELECTRON')
        ? 3000
        : programUpper.includes('MAGISTRATURA')
        ? 1800
        : 1200;

    const tariffName =
      calculatedAmount === 1200
        ? 'Bakalavr / Til Kursi Paket ($1,200)'
        : calculatedAmount === 3000
        ? 'Electron Viza Premium Paket ($3,000)'
        : calculatedAmount === 1800
        ? 'Magistratura VIP Paket ($1,800)'
        : `Maxsus Tarif Paket ($${calculatedAmount})`;

    const newContract: Contract = {
      id: 'c_' + Date.now(),
      contract_code: `CN-${studentCode}`,
      student_id: newStudent.id,
      student_name: newStudent.full_name,
      program: newStudent.program,
      tariff_name: tariffName,
      contract_amount: calculatedAmount,
      currency: 'USD',
      paid_amount: 0,
      remaining_amount: calculatedAmount,
      contract_date: new Date().toISOString().split('T')[0],
      payment_status: 'To‘lanmagan',
      status: 'Active',
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && newStudent.id) {
      const contractPayload: any = {
        contract_code: `CN-${studentCode}`,
        student_id: newStudent.id,
        program: newStudent.program,
        tariff_name: tariffName,
        contract_amount: calculatedAmount,
        currency: 'USD',
        paid_amount: 0,
        remaining_amount: calculatedAmount,
        contract_date: new Date().toISOString().split('T')[0],
        payment_status: 'To‘lanmagan',
        status: 'Active',
      };
      const { data: cData, error: cErr } = await supabase.from('contracts').insert([contractPayload]).select();
      if (cErr) console.error('[Supabase Sync ERROR] Contract insert failed:', cErr);
    }

    setContracts((prev) => [newContract, ...(Array.isArray(prev) ? prev : [])]);

    logActivity(actorName, 'Talabaga Aylantirildi', 'Students', newStudent.id, lead, newStudent);

    addNotification({
      target_role: 'CONSULTANT',
      title: 'Yangi Talaba Biriktirildi',
      message: `${newStudent.full_name} (${studentCode}) sizga konsultatsiya uchun biriktirildi. Login: ${username}`,
      type: 'success',
    });

    return newStudent;
  };

  const updateStudent = async (updatedStudent: Student, actorName: string = 'Xodim') => {
    setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
    logActivity(actorName, `Talaba Ma'lumotlari Yangilandi: ${updatedStudent.full_name}`, 'Students', updatedStudent.id, null, updatedStudent);

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('students')
          .update({
            full_name: updatedStudent.full_name,
            phone: updatedStudent.phone,
            telegram: updatedStudent.telegram || null,
            dob: updatedStudent.dob || null,
            passport_info: updatedStudent.passport_info || null,
            topik_level: updatedStudent.topik_level,
            ielts_score: updatedStudent.ielts_score,
            desired_university: updatedStudent.desired_university || null,
            desired_major: updatedStudent.desired_major || null,
            program: updatedStudent.program,
            updated_at: new Date().toISOString(),
          })
          .eq('id', updatedStudent.id);
        if (error) console.error('[Supabase Sync ERROR] Student update failed:', error);
      } catch (err) {
        console.error('Student update exception:', err);
      }
    }
  };

  const getStudentRoadmap = (studentId: string): RoadmapStage[] => {
    const safeSts = Array.isArray(students) && students.length > 0 ? students : SEED_STUDENTS;
    const targetStudent = safeSts.find((s) => s.id === studentId);
    const isCompletedStudent = targetStudent?.contract_status === 'Completed' || targetStudent?.notes?.includes('Koreyaga ketgan');

    if (isCompletedStudent) {
      return OFFICIAL_ROADMAP_STAGES.map((stageName, index) => ({
        id: `rm_${studentId}_${index + 1}`,
        student_id: studentId,
        stage_number: index + 1,
        stage_name: stageName,
        status: 'Tugallangan',
        percentage: 100,
        updated_at: new Date().toISOString(),
      }));
    }

    if (roadmaps[studentId] && Array.isArray(roadmaps[studentId]) && roadmaps[studentId].length > 0) {
      return roadmaps[studentId];
    }

    let targetStageNumber = 1;
    if (targetStudent && targetStudent.notes) {
      const match = targetStudent.notes.match(/(\d+)-bosqich/);
      if (match) {
        targetStageNumber = parseInt(match[1], 10);
      }
    }

    const initialStages: RoadmapStage[] = OFFICIAL_ROADMAP_STAGES.map((stageName, index) => {
      const stageNum = index + 1;
      let status: StageStatus = 'Boshlanmagan';
      let pct = 0;

      if (stageNum < targetStageNumber) {
        status = 'Tugallangan';
        pct = 100;
      } else if (stageNum === targetStageNumber) {
        status = targetStageNumber === 16 ? 'Tugallangan' : 'Jarayonda';
        pct = targetStageNumber === 16 ? 100 : 50;
      }

      return {
        id: `rm_${studentId}_${stageNum}`,
        student_id: studentId,
        stage_number: stageNum,
        stage_name: stageName,
        status,
        percentage: pct,
        updated_at: new Date().toISOString(),
      };
    });

    setRoadmaps((prev) => ({ ...prev, [studentId]: initialStages }));
    return initialStages;
  };

  const updateRoadmapStage = async (
    studentId: string,
    stageNumber: number,
    newStatus: RoadmapStage['status'],
    percentage: number,
    actorName: string = 'Konsultant'
  ) => {
    const stageName = OFFICIAL_ROADMAP_STAGES[stageNumber - 1] || `Bosqich ${stageNumber}`;
    setRoadmaps((prev) => {
      const current = prev[studentId] || getStudentRoadmap(studentId);
      const updated = (Array.isArray(current) ? current : []).map((st) =>
        st.stage_number === stageNumber ? { ...st, status: newStatus, percentage, updated_at: new Date().toISOString() } : st
      );
      return { ...prev, [studentId]: updated };
    });

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('consulting_progress')
          .upsert({
            student_id: studentId,
            stage_number: stageNumber,
            stage_name: stageName,
            status: newStatus,
            percentage,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'student_id,stage_number' });
        if (error) console.error('[Supabase ERROR] Consulting progress update failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Consulting progress exception:', err);
      }
    }

    logActivity(actorName, `Yo‘l xaritasi ${stageNumber}-bosqich yangilandi`, 'ConsultingRoadmap', studentId, null, { stageNumber, newStatus, percentage });

    addNotification({
      target_role: 'STUDENT',
      student_id: studentId,
      title: 'Yo‘l Xaritangiz Yangilandi 🎓',
      message: `Konsultatsiyangiz ${stageNumber}-bosqich: "${stageName}" ga (${newStatus}) o‘tkazildi.`,
      type: 'info',
    });
  };

  const getStudentDocuments = (studentId: string): DocumentItem[] => {
    const existing = documents[studentId] || [];

    const targetStudent = (Array.isArray(students) ? students : []).find((s) => s.id === studentId);
    const isCompletedStudent = targetStudent?.contract_status === 'Completed' || targetStudent?.notes?.includes('Koreyaga ketgan');

    return OFFICIAL_DOCUMENT_TYPES.map((officialDocName, index) => {
      const existingDoc = Array.isArray(existing)
        ? existing.find((d) => d && (d.doc_type === officialDocName || d.doc_type?.includes(officialDocName.slice(0, 10)))) || existing[index]
        : undefined;

      const defaultStatus = isCompletedStudent ? 'Verified' : 'Required';

      return {
        id: existingDoc?.id || `doc_${studentId}_${index + 1}`,
        student_id: studentId,
        doc_type: officialDocName,
        status: existingDoc?.status || defaultStatus,
        file_name: existingDoc?.file_name,
        file_url: existingDoc?.file_url,
        notes: existingDoc?.notes,
        updated_at: existingDoc?.updated_at || new Date().toISOString(),
      };
    });
  };

  const updateDocumentStatus = async (
    studentId: string,
    docType: string,
    newStatus: DocumentItem['status'],
    notes?: string,
    actorName: string = 'Konsultant',
    fileName?: string
  ) => {
    setDocuments((prev) => {
      const current = prev[studentId] || getStudentDocuments(studentId);
      const updated = (Array.isArray(current) ? current : []).map((d) =>
        d.doc_type === docType
          ? {
              ...d,
              status: newStatus,
              notes,
              file_name: fileName || d.file_name || `${docType.toLowerCase().replace(/\s+/g, '_')}_file.pdf`,
              updated_at: new Date().toISOString(),
            }
          : d
      );
      return { ...prev, [studentId]: updated };
    });

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('documents')
          .upsert({
            student_id: studentId,
            doc_type: docType,
            status: newStatus,
            notes: notes || null,
            file_url: fileName || null,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'student_id,doc_type' });
        if (error) console.error('[Supabase ERROR] Document status update failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Document status exception:', err);
      }
    }

    logActivity(actorName, `Hujjat statusi: ${docType} (${newStatus})`, 'Documents', studentId, null, { docType, newStatus, fileName });
  };

  const addPayment = async (paymentData: Omit<Payment, 'id'>, actorName: string = 'Kassa / Rahbar') => {
    let newPayment: Payment = {
      ...paymentData,
      id: 'p_' + Date.now(),
    };

    const isUuid = (str?: string) =>
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    if (isSupabaseConfigured() && supabase) {
      // Resolve valid PostgreSQL student_id UUID
      let targetStudentId = paymentData.student_id;
      if (!isUuid(targetStudentId)) {
        const matchedStudent = (Array.isArray(students) ? students : []).find(
          (s) => s.id === paymentData.student_id || s.student_code === paymentData.student_id || s.phone === paymentData.student_id
        );
        if (matchedStudent && isUuid(matchedStudent.id)) {
          targetStudentId = matchedStudent.id;
        } else {
          const dbStudent = (Array.isArray(students) ? students : []).find((s) => isUuid(s.id));
          if (dbStudent) targetStudentId = dbStudent.id;
        }
      }

      // Resolve valid PostgreSQL contract_id UUID
      let targetContractId = paymentData.contract_id;
      if (!isUuid(targetContractId)) {
        const matchedContract = (Array.isArray(contracts) ? contracts : []).find(
          (c) => c.student_id === paymentData.student_id || c.student_id === targetStudentId
        );
        if (matchedContract && isUuid(matchedContract.id)) {
          targetContractId = matchedContract.id;
        } else {
          targetContractId = undefined;
        }
      }

      const dbPayload: any = {
        student_id: isUuid(targetStudentId) ? targetStudentId : null,
        contract_id: isUuid(targetContractId) ? targetContractId : null,
        amount: paymentData.amount,
        currency: paymentData.currency || 'USD',
        payment_date: paymentData.payment_date || new Date().toISOString(),
        payment_method: paymentData.payment_method || 'Naqd',
        status: paymentData.status || 'To‘liq to‘langan',
        receipt_ref: paymentData.receipt_ref || null,
        notes: paymentData.notes || null,
      };

      try {
        const { data, error } = await supabase.from('payments').insert([dbPayload]).select();
        if (error) {
          console.error('[Supabase ERROR] Payment insert failed:', error);
        } else if (data && data.length > 0) {
          newPayment = data[0] as Payment;
        }
      } catch (err) {
        console.error('[Supabase Exception] Payment insert exception:', err);
      }
    }

    setPayments((prev) => [newPayment, ...(Array.isArray(prev) ? prev.filter((p) => p.id !== newPayment.id) : [])]);

    setContracts((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) => {
        if (c.student_id === paymentData.student_id || (newPayment.student_id && c.student_id === newPayment.student_id)) {
          const newPaid = c.paid_amount + paymentData.amount;
          const newRem = Math.max(0, c.contract_amount - newPaid);
          const payStatus = newRem === 0 ? 'To‘liq to‘langan' : 'Qisman to‘langan';

          if (isSupabaseConfigured() && supabase && c.id && isUuid(c.id)) {
            supabase
              .from('contracts')
              .update({ paid_amount: newPaid, remaining_amount: newRem, payment_status: payStatus, updated_at: new Date().toISOString() })
              .eq('id', c.id)
              .then(({ error }: { error: any }) => {
                if (error) console.error('[Supabase ERROR] Contract update after payment failed:', error);
              });
          }

          return { ...c, paid_amount: newPaid, remaining_amount: newRem, payment_status: payStatus };
        }
        return c;
      })
    );

    logActivity(actorName, `To‘lov Qabul Qilindi: $${paymentData.amount}`, 'Payments', newPayment.id, null, newPayment);
  };

  const addFollowUp = async (item: Omit<FollowUp, 'id' | 'created_at'>): Promise<FollowUp> => {
    let created: FollowUp = {
      ...item,
      id: 'f_' + Date.now(),
      created_at: new Date().toISOString(),
    };

    const isUuid = (str?: string) =>
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          lead_id: isUuid(item.lead_id) ? item.lead_id : null,
          student_id: isUuid(item.student_id) ? item.student_id : null,
          assigned_to: item.assigned_to || null,
          title: item.title,
          follow_up_date: item.follow_up_date,
          completed: item.completed || false,
          notes: item.notes || null,
        };
        const { data, error } = await supabase.from('follow_ups').insert([dbPayload]).select();
        if (error) {
          console.error('[Supabase ERROR] Follow-up insert failed:', error);
        } else if (data && data.length > 0) {
          created = data[0] as FollowUp;
        }
      } catch (err) {
        console.error('[Supabase Exception] Follow-up insert exception:', err);
      }
    }

    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev.filter((f) => f.id !== created.id) : [];
      const updated = [created, ...safe];
      localStorage.setItem('dongeun_follow_ups_backup', JSON.stringify(updated));
      return updated;
    });
    return created;
  };

  const updateFollowUp = async (id: string, updates: Partial<FollowUp>) => {
    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      const updated = safe.map((f) => (f.id === id ? { ...f, ...updates } : f));
      localStorage.setItem('dongeun_follow_ups_backup', JSON.stringify(updated));
      return updated;
    });

    if (isSupabaseConfigured() && supabase && !id.startsWith('f_')) {
      try {
        const { error } = await supabase.from('follow_ups').update(updates).eq('id', id);
        if (error) console.error('[Supabase ERROR] Follow-up update failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Follow-up update exception:', err);
      }
    }
  };

  const deleteFollowUp = async (id: string) => {
    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      const updated = safe.filter((f) => f.id !== id);
      localStorage.setItem('dongeun_follow_ups_backup', JSON.stringify(updated));
      return updated;
    });

    if (isSupabaseConfigured() && supabase && !id.startsWith('f_')) {
      try {
        const { error } = await supabase.from('follow_ups').delete().eq('id', id);
        if (error) console.error('[Supabase ERROR] Follow-up delete failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Follow-up delete exception:', err);
      }
    }
  };

  // Submit Student Tariff Change Request
  const submitTariffChangeRequest = (
    studentId: string,
    studentName: string,
    oldPackage: string,
    newPackage: string,
    newPriceDisplay: string,
    numericPrice: number,
    reason?: string
  ) => {
    const newReq: TariffChangeRequest = {
      id: 'tr_' + Date.now(),
      student_id: studentId,
      student_name: studentName,
      old_package: oldPackage,
      new_package: newPackage,
      new_price: newPriceDisplay,
      numeric_price: numericPrice,
      reason,
      status: 'PENDING',
      requested_at: new Date().toISOString(),
    };

    setTariffRequests((prev) => [newReq, ...(Array.isArray(prev) ? prev : [])]);

    logActivity(studentName, `Tarif Paketini O‘zgartirish So‘rovi (${newPackage})`, 'TariffChangeRequests', newReq.id, oldPackage, newPackage);

    // Notify ALL employee roles
    const notifyMessage = `Talaba ${studentName} o‘z tarifini "${oldPackage}"dan "${newPackage} (${newPriceDisplay})"` +
      (reason ? ` ga o‘zgartirish so‘radi. Sabab: ${reason}` : ' ga o‘zgartirish so‘radi.');

    ['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN'].forEach((r) => {
      addNotification({
        target_role: r as any,
        title: '🔔 TARIFNI O‘ZGARTIRISH SO‘ROVI',
        message: notifyMessage,
        type: 'warning',
      });
    });
  };

  // Approve Tariff Change Request & Automatically Update Contract Amount + Dashboard Metrics
  const approveTariffChangeRequest = (requestId: string, reviewerName: string = 'Konsultant / Rahbar') => {
    const safeReqs = Array.isArray(tariffRequests) ? tariffRequests : [];
    const req = safeReqs.find((r) => r.id === requestId);
    if (!req) return;

    // 1. Update request status to APPROVED
    setTariffRequests((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === requestId ? { ...r, status: 'APPROVED', reviewed_at: new Date().toISOString(), reviewed_by: reviewerName } : r
      )
    );

    // 2. Automatically update Contract Amount and Payment Status
    setContracts((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) => {
        if (c.student_id === req.student_id) {
          const newAmount = req.numeric_price || c.contract_amount;
          const newRem = Math.max(0, newAmount - c.paid_amount);
          const payStatus = newRem === 0 ? 'To‘liq to‘langan' : c.paid_amount > 0 ? 'Qisman to‘langan' : 'To‘lanmagan';
          return {
            ...c,
            tariff_name: `${req.new_package} (${req.new_price})`,
            contract_amount: newAmount,
            remaining_amount: newRem,
            payment_status: payStatus,
          };
        }
        return c;
      })
    );

    // 3. Automatically update Student Profile Program
    setStudents((prev) =>
      (Array.isArray(prev) ? prev : []).map((s) => (s.id === req.student_id ? { ...s, program: req.new_package, updated_at: new Date().toISOString() } : s))
    );

    logActivity(reviewerName, `Tarif So‘rovi Tasdiqlandi (${req.new_package})`, 'TariffChangeRequests', requestId, req.old_package, req.new_package);

    // Notify Student
    addNotification({
      target_role: 'STUDENT',
      student_id: req.student_id,
      title: 'Tarifingiz Muvaffaqiyatli Yangilandi! 🎉',
      message: `Tarif paketiz tasdiqlandi va rasman "${req.new_package}" (${req.new_price}) ga o‘zgartirildi. Shartnoma balansingiz avtomatik yangilandi.`,
      type: 'success',
    });

    // Notify Director & Team
    addNotification({
      target_role: 'DIRECTOR',
      title: 'Tarif O‘zgarishi va Shartnoma Yangilandi 💵',
      message: `Xodim ${reviewerName} talabaning ${req.student_name} tarifini "${req.new_package}" ($${req.numeric_price}) ga tasdiqladi.`,
      type: 'success',
    });
  };

  // Reject Tariff Change Request
  const rejectTariffChangeRequest = (requestId: string, reviewerName: string = 'Konsultant / Rahbar') => {
    const safeReqs = Array.isArray(tariffRequests) ? tariffRequests : [];
    const req = safeReqs.find((r) => r.id === requestId);
    if (!req) return;

    setTariffRequests((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) =>
        r.id === requestId ? { ...r, status: 'REJECTED', reviewed_at: new Date().toISOString(), reviewed_by: reviewerName } : r
      )
    );

    logActivity(reviewerName, `Tarif So‘rovi Rad Etildi`, 'TariffChangeRequests', requestId, null, req);

    addNotification({
      target_role: 'STUDENT',
      student_id: req.student_id,
      title: 'Tarif So‘rovingiz Rad Etildi ⚠️',
      message: `Tarifingizni "${req.new_package}" ga o‘zgartirish so‘rovi xodimlar tomonidan rad etildi. Qo‘shimcha ma’lumot uchun konsultantingizga murojaat qiling.`,
      type: 'error',
    });
  };

  const addExpense = useCallback((expenseData: Omit<Expense, 'id' | 'created_at'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
    logActivity(expenseData.logged_by, 'Xarajat Kiritildi', 'Expenses', newExpense.id, null, newExpense);
    addNotification({
      target_role: 'DIRECTOR',
      title: '💳 YANGI XARAJAT KIRITILDI',
      message: `${expenseData.logged_by} tomonidan "${expenseData.title}" ($${expenseData.amount}) xarajati kiritildi.`,
      type: 'info',
    });
  }, [addNotification]);

  const updateExpense = useCallback((id: string, updatedData: Partial<Expense>, actorName?: string) => {
    setExpenses((prev) =>
      prev.map((exp) => (exp.id === id ? { ...exp, ...updatedData } : exp))
    );
    if (actorName) {
      logActivity(actorName, 'Xarajat Tahrirlandi', 'Expenses', id, null, updatedData);
    }
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  }, []);

  const addSalesScript = useCallback((scriptData: Omit<SalesScript, 'id'>, actorName?: string) => {
    const newScript: SalesScript = {
      ...scriptData,
      id: `script-${Date.now()}`,
    };
    setSalesScripts((prev) => [newScript, ...prev]);
    if (actorName) {
      logActivity(actorName, 'Yangi Sotuv Skripti Qo‘shildi', 'SalesScripts', newScript.id, null, newScript);
    }
  }, []);

  const addQuizQuestion = useCallback((questionData: Omit<QuizQuestion, 'id'>, actorName?: string) => {
    const newQuestion: QuizQuestion = {
      ...questionData,
      id: `quiz-${Date.now()}`,
    };
    setQuizQuestions((prev) => [newQuestion, ...prev]);
    if (actorName) {
      logActivity(actorName, 'Yangi Test Savoli Qo‘shildi', 'QuizQuestions', newQuestion.id, null, newQuestion);
    }
  }, []);

  const safeEmployees = Array.isArray(employees) && employees.length > 0 ? employees : SEED_EMPLOYEES;
  const safeLeads = Array.isArray(leads) && leads.length > 0 ? leads : SEED_LEADS;
  const safeStudents = Array.isArray(students) && students.length > 0 ? students : SEED_STUDENTS;
  const safeContracts = Array.isArray(contracts) ? contracts : SEED_CONTRACTS;
  const safePayments = Array.isArray(payments) ? payments : SEED_PAYMENTS;
  const safeLogs = Array.isArray(logs) ? logs : SEED_LOGS;
  const safeExpenses = Array.isArray(expenses) ? expenses : SEED_EXPENSES;
  const safeSalesScripts = Array.isArray(salesScripts) ? salesScripts : SALES_SCRIPTS_DATA;
  const safeQuizQuestions = Array.isArray(quizQuestions) ? quizQuestions : QUIZ_QUESTIONS_DATA;

  return (
    <CentralDataContext.Provider
      value={{
        employees: safeEmployees,
        leads: safeLeads,
        students: safeStudents,
        contracts: safeContracts,
        payments: safePayments,
        logs: safeLogs,
        expenses: safeExpenses,
        salesScripts: safeSalesScripts,
        quizQuestions: safeQuizQuestions,
        tariffRequests: Array.isArray(tariffRequests) ? tariffRequests : [],
        universities,
        consultants,
        followUps,
        loading,
        saveEmployee,
        deleteEmployee,
        addLead,
        updateLeadStatus,
        updateLead,
        deleteLead,
        convertLeadToStudent,
        getStudentRoadmap,
        updateRoadmapStage,
        getStudentDocuments,
        updateDocumentStatus,
        addPayment,
        addFollowUp,
        updateFollowUp,
        deleteFollowUp,
        addExpense,
        updateExpense,
        deleteExpense,
        addSalesScript,
        addQuizQuestion,
        submitTariffChangeRequest,
        approveTariffChangeRequest,
        rejectTariffChangeRequest,
        updateStudent,
        logActivity,
      }}
    >
      {children}
    </CentralDataContext.Provider>
  );
};

export const useCentralDataContext = () => {
  const context = useContext(CentralDataContext);
  if (!context) {
    throw new Error('useCentralDataContext must be used within a CentralDataProvider');
  }
  return context;
};
