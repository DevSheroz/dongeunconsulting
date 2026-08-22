# 🚀 DONG-EUN CONSULTING - WEB-BASED CRM & KOREA EDUCATION PLATFORM

**Slogan**: *"ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"*  
**Rasmiy Telefon**: `+998 87 105-17-70`  
**Mualliflik Yozuvi**: `System Created & Developed by KHOLIKOV BOTIRALI. All Rights Reserved.`

---

## 📌 1. Loyiha Haqida

Ushbu platforma **DONG-EUN CONSULTING** kompaniyasi uchun mo‘ljallangan markazlashgan ko‘p foydalanuvchili WEB-CRM va Koreya ta’lim konsalting platformasidir.

Loyiha quyidagi 5 ta tizim rolini to‘liq qo‘llab-quvvatlaydi:
1. **STUDENT** (`talaba` / `talaba123`)
2. **CONSULTANT** (`konsultant` / `konsultant123`)
3. **CALL_CENTER** (`callcenter` / `callcenter123`)
4. **DIRECTOR** (`rahbar` / `rahbar123`)
5. **ADMIN** (`admin` / `admin123`)

---

## 🛠️ 2. Texnologiyalar Steki

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Lucide React Icons
- **Backend / Database**: Supabase PostgreSQL, Supabase Realtime, Supabase Auth, Row Level Security (RLS)
- **Deploy**: Netlify (`netlify.toml`, `public/_redirects`), Vercel (`vercel.json`)
- **PWA**: Web App Manifest (`public/manifest.json`), Service Worker (`public/sw.js`)

---

## 🚀 3. Ishga Tushirish Yo‘riqnomasi

### Ishchi papka: `D:\2`

1. **Kutubxonalarni o‘rnatish**:
   ```bash
   cd D:\2
   npm install
   ```

2. **Lokal serverda ishga tushirish**:
   ```bash
   npm run dev
   ```
   Brauzerda `http://localhost:5173` manzilini oching.

3. **Production build yaratish va tekshirish**:
   ```bash
   npm run build
   ```

---

## 🗄️ 4. Supabase Bazasini O‘rnatish

Loyihaning markaziy ma’lumotlar bazasi `supabase/schema.sql` faylida berilgan:
1. [Supabase Console](https://supabase.com) ga kiring va yangi loyiha yarating.
2. **SQL Editor** bo‘limiga o‘tib, `supabase/schema.sql` fayli mazmunini nusxalab ishga tushiring.
3. Loiyhadagi `.env` fayliga `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` ni joylashtiring.

---

## 🔐 5. Demo Kirish Ma’lumotlari

- **Talaba**: `talaba` / `talaba123`
- **Konsultant**: `konsultant` / `konsultant123`
- **Call Center**: `callcenter` / `callcenter123`
- **Rahbar**: `rahbar` / `rahbar123`
- **Admin**: `admin` / `admin123`
