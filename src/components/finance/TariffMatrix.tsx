import React, { useState, useEffect } from 'react';
import { Award, Check, Sparkles, ExternalLink, Edit3 } from 'lucide-react';
import { Button } from '../common/Button';
import { TariffDetailModal, TariffItemDetail } from './TariffDetailModal';
import { EditTariffModal, EditableTariff } from './EditTariffModal';
import { useAuth } from '../../contexts/AuthContext';

interface TariffCategory {
  title: string;
  subtitle: string;
  items: {
    name: string;
    price: string;
    badge?: string;
    includes: string[];
  }[];
}

const INITIAL_TARIFFS: TariffCategory[] = [
  {
    title: '1. TIL KURSI — TOPIKSIZ',
    subtitle: 'Noldan Koreys tilini o‘rganish va til kursiga kirish paketi',
    items: [
      {
        name: 'Premium Paket',
        price: '$10,500',
        badge: 'Top VIP Paket',
        includes: [
          '⚠️ DIQQAT: Faqat biz ko‘rsatgan darajangizga mos universitetlar va yo‘nalishlarga hujjat topshiriladi (Universitetni o‘zingiz tanlash imkoniyati yo‘q).',
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – universitetga ariza topshirish to‘lovi kiritilgan;',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Ota-ona yillik daromadini shakllantirish;',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $13,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          '1 yillik (4 ta semestr) kontrakt to‘lovini to‘lab berish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          '4 oylik KDB bank hisob raqamiga pul qo‘yib berish ($6,500 - $8,000 miqdorida);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Dong – Eun Consulting tomonidan belgilangan sanaga Aviabilet sotib olib berish;',
          'Toshkent shahridan kuzatib yuborish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga joylashtirish (belgilangan sanada uchilsa);',
          '🔒 KAFOLAT: VIZA chiqmagan taqdirda $10,500 to‘lov 100% to‘liqligicha qaytarib beriladi.'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,800',
        badge: 'Mashhur Paket',
        includes: [
          '⚠️ DIQQAT: Faqat biz ko‘rsatgan darajangizga mos universitetlar va yo‘nalishlarga hujjat topshiriladi (Universitetni o‘zingiz tanlash imkoniyati yo‘q).',
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – universitetga ariza topshirish to‘lovi kiritilgan;',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $13,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Toshkent shahridan kuzatib yuborish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga joylashtirish (belgilangan sanada uchilsa);',
          '💳 TO‘LOV TARTIBI: $400 – to‘lov oldindan, $1,400 – Viza chiqqanidan keyin.',
          '🔒 SHART: Viza chiqmasa $1,400 to‘lov amalga oshirilmaydi, $400 oldindan to‘lov va boshqa shaxsiy xarajatlar qaytarilmaydi.'
        ],
      },
    ],
  },
  {
    title: '2. TIL KURSI — TOPIK 1',
    subtitle: 'TOPIK 1 darajadagilar uchun maxsus til kursi paketi',
    items: [
      {
        name: 'Premium Paket',
        price: '$10,500',
        badge: 'Top VIP Paket',
        includes: [
          '⚠️ DIQQAT: Faqat biz ko‘rsatgan darajangizga mos universitetlar va yo‘nalishlarga hujjat topshiriladi (Universitetni o‘zingiz tanlash imkoniyati yo‘q).',
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – universitetga ariza topshirish to‘lovi kiritilgan;',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Ota-ona yillik daromadini shakllantirish;',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $13,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          '1 yillik (4 ta semestr) kontrakt to‘lovini to‘lab berish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          '4 oylik KDB bank hisob raqamiga pul qo‘yib berish ($6,500 - $8,000 miqdorida);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Dong – Eun Consulting tomonidan belgilangan sanaga Aviabilet sotib olib berish;',
          'Toshkent shahridan kuzatib yuborish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga joylashtirish (belgilangan sanada uchilsa);',
          '🔒 KAFOLAT: VIZA chiqmagan taqdirda $10,500 to‘lov 100% to‘liqligicha qaytarib beriladi.'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,800',
        badge: 'Mashhur Paket',
        includes: [
          '⚠️ DIQQAT: Faqat biz ko‘rsatgan darajangizga mos universitetlar va yo‘nalishlarga hujjat topshiriladi (Universitetni o‘zingiz tanlash imkoniyati yo‘q).',
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – universitetga ariza topshirish to‘lovi kiritilgan;',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $13,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Toshkent shahridan kuzatib yuborish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga joylashtirish (belgilangan sanada uchilsa);',
          '💳 TO‘LOV TARTIBI: $400 – to‘lov oldindan, $1,400 – Viza chiqqanidan keyin.',
          '🔒 SHART: Viza chiqmasa $1,400 to‘lov amalga oshirilmaydi, $400 oldindan to‘lov va boshqa shaxsiy xarajatlar qaytarilmaydi.'
        ],
      },
    ],
  },
  {
    title: '3. KASBIY TA’LIM — TOPIK 2 / IELTS 5.5',
    subtitle: 'Kasbiy ta’lim va kollej dasturlari',
    items: [
      {
        name: 'Econom Paket',
        price: '$400',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi).'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,200',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet olishda yordam berish, Aeroportgacha kuzatib qo‘yish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Standart+ Paket',
        price: '$3,000',
        badge: 'Kengaytirilgan',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish, yo‘lkira xarajatlarini qoplash (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish va yo‘lkira xarajatlarini qoplash;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Premium Paket',
        price: '$5,000',
        badge: 'Kengaytirilgan VIP',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovini to‘lab berish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet sotib olib berish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
    ],
  },
  {
    title: '4. KASBIY TA’LIM ELECTRON VIZA — TOPIK 3 / IELTS 5.5',
    subtitle: 'Electron viza orqali tezlashtirilgan kirish',
    items: [
      {
        name: 'Premium Paket',
        price: '$5,500',
        badge: 'Top VIP Paket',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovini to‘lab berish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet sotib olib berish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Standart+ Paket',
        price: '$3,000',
        badge: 'Kengaytirilgan',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish, yo‘lkira xarajatlarini qoplash (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish va yo‘lkira xarajatlarini qoplash;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,500',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet olishda yordam berish, Aeroportgacha kuzatib qo‘yish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
    ],
  },
  {
    title: '5. BAKALAVR — TOPIK 3 / IELTS 5.5',
    subtitle: 'Oliy ta’lim Bakalavriat darajasi',
    items: [
      {
        name: 'Econom Paket',
        price: '$400',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi).'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,200',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet olishda yordam berish, Aeroportgacha kuzatib qo‘yish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Standart+ Paket',
        price: '$3,000',
        badge: 'Kengaytirilgan',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish, yo‘lkira xarajatlarini qoplash (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish va yo‘lkira xarajatlarini qoplash;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Premium Paket',
        price: 'Kelishiladi',
        badge: 'Individual',
        includes: ['Shaxsiy prorektor hamrohligi', 'Individual shartnoma'],
      },
    ],
  },
  {
    title: '6. MAGISTRATURA — TOPIK 3 / IELTS 5.5',
    subtitle: 'Magistratura va Ilmiy ilmiy izlanishlar',
    items: [
      {
        name: 'Econom Paket',
        price: '$400',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi).'
        ],
      },
      {
        name: 'Standard Paket',
        price: '$1,200',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Aviabilet olishda yordam berish, Aeroportgacha kuzatib qo‘yish;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Standart+ Paket',
        price: '$3,000',
        badge: 'Kengaytirilgan',
        includes: [
          'Barcha hujjatlarni apostil va tarjima qilish;',
          'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
          'Study plan (o‘qish rejasi) yozib berish;',
          'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
          'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
          'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
          'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
          'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
          'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
          '1 oylik KDB bank hisob raqamiga pul qo‘yib berish, yo‘lkira xarajatlarini qoplash (1 oylik bank shot);',
          'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
          'Toshkent shahriga birga borib Vizaga topshirish va yo‘lkira xarajatlarini qoplash;',
          'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
          'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
        ],
      },
      {
        name: 'Premium Paket',
        price: 'Kelishiladi',
        badge: 'Individual',
        includes: ['To‘liq VIP akademik hamrohlik', 'Individual shartnoma'],
      },
    ],
  },
];

const OFFICIAL_ECONOM_INCLUDES = [
  'Barcha hujjatlarni apostil va tarjima qilish;',
  'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
  'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
  'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
  'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
  'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
  'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
  'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
  'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi).'
];

const OFFICIAL_STANDARD_INCLUDES = [
  'Barcha hujjatlarni apostil va tarjima qilish;',
  'Suhbatga tayyorgarlik – ya\'ni universitet qabul jarayonlariga puxta tayyorgarlik ko‘rishda yordam berish;',
  'Study plan (o‘qish rejasi) yozishda ko‘maklashish (agar o‘zi yozolmasa, qo‘shimcha to‘lov evaziga yozib berish);',
  'Application fee (ariza to‘lovi) – faqat 1 ta universitet ariza to‘lovi kiritilgan (qo‘shimcha universitetlar alohida to‘lanadi);',
  'Barcha hujjatlarni universitetga jo‘natish va qabul jarayonini kuzatib borish (pochta xarajatlari kiritilgan);',
  'Universitet uchun 1 kunlik bank hisob raqamingizga $20,000 miqdoridagi pulni qo‘yib berish (1-kunlik bank shot);',
  'Universitetga muvaffaqiyatli qabul qilinishini ta’minlash;',
  'Kontrakt to‘lovi bo‘yicha maslahat – to‘lov jarayonida yo‘l-yo‘riq ko‘rsatish;',
  'Koreyada ishlatish uchun sim karta va bank kartasi taqdim etish (sim karta 2 oy davomida bepul ishlaydi);',
  'Ota-Ona yillik daromadini shakllantirishda yordam berish (haqiqiysini, uy va mashina kabilar bilan);',
  'Janubiy Koreya Elchixonasiga o‘qish vizasi uchun talab qilinadigan barcha hujjatlarni tayyorlash;',
  'Toshkent shahriga birga borib Vizaga topshirish;',
  'Tur agent, viza, med ko‘rik to‘lovlari ham ushbu tarif ichiga kiritilgan;',
  'Aviabilet olishda yordam berish, Aeroportgacha kuzatib qo‘yish;',
  'Janubiy Koreyadagi Incheon aeroportida kutib olish va yotoqxonaga (yoki kvartiraga) joylashtirish (belgilangan sanada uchilsa);'
];

export const TariffMatrix: React.FC = () => {
  const { role } = useAuth();
  const isEmployee = role !== 'STUDENT';

  const [tariffs, setTariffs] = useState<TariffCategory[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_tariffs_v40');
      if (saved && saved !== 'undefined') {
        const parsed: TariffCategory[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Force migration: ensure Standart+, Econom, and Standard packages have their official service lists!
          return parsed.map((cat) => ({
            ...cat,
            items: cat.items.map((it) => {
              const lowerName = it.name.toLowerCase();
              if (lowerName.includes('standart+') || lowerName.includes('standard+')) {
                return { ...it, price: '$3,000' };
              }
              if (lowerName.includes('econom') || lowerName.includes('ekonom')) {
                if (!Array.isArray(it.includes) || it.includes.length < 5) {
                  return { ...it, includes: OFFICIAL_ECONOM_INCLUDES };
                }
              }
              if (lowerName === 'standard paket' && !cat.title.toUpperCase().includes('TIL KURSI')) {
                if (!Array.isArray(it.includes) || it.includes.length < 5) {
                  return { ...it, includes: OFFICIAL_STANDARD_INCLUDES };
                }
              }
              return it;
            }),
          }));
        }
      }
      localStorage.setItem('dongeun_tariffs_v40', JSON.stringify(INITIAL_TARIFFS));
      return INITIAL_TARIFFS;
    } catch {
      return INITIAL_TARIFFS;
    }
  });

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('dongeun_tariffs_v40', JSON.stringify(tariffs));
  }, [tariffs]);

  const [selectedTariff, setSelectedTariff] = useState<TariffItemDetail | null>(null);
  const [editingTariff, setEditingTariff] = useState<EditableTariff | null>(null);

  // Sync tariffs across tabs via localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dongeun_tariffs_v40' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTariffs(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const safeTariffs = Array.isArray(tariffs) ? tariffs : INITIAL_TARIFFS;

  const handleCardClick = (catIndex: number, itemIndex: number, catTitle: string, catSubtitle: string, item: TariffCategory['items'][0]) => {
    setSelectedTariff({
      categoryIndex: catIndex,
      itemIndex: itemIndex,
      categoryTitle: catTitle,
      categorySubtitle: catSubtitle,
      name: item.name,
      price: item.price,
      badge: item.badge,
      includes: item.includes,
    });
  };

  const handleOpenEditModal = (catIndex: number, itemIndex: number, catTitle: string, item: TariffCategory['items'][0]) => {
    setEditingTariff({
      categoryIndex: catIndex,
      itemIndex: itemIndex,
      categoryTitle: catTitle,
      name: item.name,
      price: item.price,
      badge: item.badge,
      includes: item.includes,
    });
  };

  const handleSaveTariff = (
    catIdx: number,
    itemIdx: number,
    updated: { name: string; price: string; badge?: string; includes: string[] }
  ) => {
    setTariffs((prev) => {
      const safePrev = Array.isArray(prev) ? prev : INITIAL_TARIFFS;

      // 100% Independent Category Logic: Editing a tariff ONLY updates that exact slot!
      const next = safePrev.map((cat, cIdx) => {
        if (cIdx === catIdx) {
          return {
            ...cat,
            items: (cat.items || []).map((it, iIdx) => (iIdx === itemIdx ? { ...it, ...updated } : it)),
          };
        }
        return cat;
      });

      localStorage.setItem('dongeun_tariffs_v7', JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            <span>RASMIY TARIFLAR MATRITSASI (DONG-EUN CONSULTING)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEmployee
              ? 'Paket ustiga bosib ma’lumotlarni ko‘rishingiz yoki "Tahrirlash" tugmasi orqali narxlarni o‘zgartirishingiz mumkin.'
              : 'Paket ustiga bosib batafsil ma’lumotlarni ko‘rishingiz mumkin.'}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {safeTariffs.map((cat, catIdx) => (
          <div key={catIdx} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-dongeun-navy uppercase tracking-wider">
                  {cat.title}
                </h4>
                <p className="text-xs text-slate-500">{cat.subtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(Array.isArray(cat.items) ? cat.items : []).map((item, itemIdx) => (
                <div
                  key={itemIdx}
                  className="group relative rounded-xl bg-slate-50 p-4 border border-slate-200 flex flex-col justify-between hover:border-dongeun-royal hover:shadow-md transition-all cursor-pointer"
                >
                  {item.badge && (
                    <span className="absolute -top-2.5 right-3 bg-dongeun-royal text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      {item.badge}
                    </span>
                  )}

                  <div onClick={() => handleCardClick(catIdx, itemIdx, cat.title, cat.subtitle, item)}>
                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-dongeun-royal transition-colors">
                      {item.name}
                    </h5>
                    <div className="text-xl font-black text-dongeun-royal my-1.5">{item.price}</div>
                    <ul className="space-y-1.5 mt-3 text-[11px] text-slate-600">
                      {(Array.isArray(item.includes) ? item.includes : []).map((inc, incIdx) => (
                        <li key={incIdx} className="leading-snug">
                          <span>• {inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-[11px] font-bold">
                    <button
                      onClick={() => handleCardClick(catIdx, itemIdx, cat.title, cat.subtitle, item)}
                      className="text-dongeun-royal hover:underline flex items-center gap-1"
                    >
                      <span>Batafsil →</span>
                    </button>

                    {/* Edit Button for Employees ONLY */}
                    {isEmployee && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditModal(catIdx, itemIdx, cat.title, item);
                        }}
                        className="text-slate-500 hover:text-dongeun-royal font-bold bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs hover:border-dongeun-royal"
                      >
                        <span>Tahrirlash</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Tariff Details Modal */}
      {selectedTariff && (
        <TariffDetailModal
          isOpen={!!selectedTariff}
          onClose={() => setSelectedTariff(null)}
          tariff={selectedTariff}
          onOpenEditModal={(t) =>
            handleOpenEditModal(
              t.categoryIndex,
              t.itemIndex,
              t.categoryTitle,
              safeTariffs[t.categoryIndex]?.items[t.itemIndex]
            )
          }
        />
      )}

      {/* Edit Tariff Modal (Employees ONLY) */}
      {editingTariff && (
        <EditTariffModal
          isOpen={!!editingTariff}
          onClose={() => setEditingTariff(null)}
          tariff={editingTariff}
          onSave={handleSaveTariff}
        />
      )}
    </div>
  );
};
