import { SalesScript, UniversityFlashcard, QuizQuestion } from '../types';

export const SALES_SCRIPTS_DATA: SalesScript[] = [
  {
    id: 'script-1',
    title: 'E’tiroz: "Konsalting to‘lovi qimmat ekan"',
    category: 'NARX_VA_DISCOUNT',
    customer_objection: 'Boshqa konsalting agentliklarida xizmat haqi arzonroq ekan, sizlarda negadir qimmat?',
    recommended_answer:
      'Tushunaman, narx har doim muhim o‘rinda turadi. Lekin Dong-Eun Consulting shunchaki shartnoma tuzib qo‘ymaydi. Biz siz bilan universitet tanlashdan tortib, Koreyada kutib olish, yotoqxona va 100% kafolatlangan viza jarayonigacha birga bo‘lamiz. Eng muhimi, biz elchixona rad etish xavfini 0% ga tushiruvchi hujjatlar ekspertizasini taqdim etamiz.',
    tips: 'Mijozga pul tejash emas, xavfsizlik va 100% viza kafolati asosiy qiymat ekanini eslatib o‘ting.',
    key_selling_points: [
      '100% Shaffof hujjatlar tayyorlash va elchixona suhbatiga tayyorlov',
      'Koreyadagi rasmiy vakillarimiz orqali kutib olish va yotoqxonaga joylashtirish',
      'Qayta topshirishsiz 1-martadanoq viza olish imkoniyati',
    ],
  },
  {
    id: 'script-2',
    title: 'E’tiroz: "Koreys tili (TOPIK) yoki IELTS bilmayman"',
    category: 'TILLAR_VA_VIZA',
    customer_objection: 'Men hali Koreys tilini ham, ingliz tilini ham bilmayman. Koreyaga keta olamanmi?',
    recommended_answer:
      'Albatta keta olasiz! Koreya universitetlarida til bilmaydigan talabalar uchun maxsus "Til Kursi (Language Program)" mavjud. 1 yil davomida universitetning o‘zida intensiv Koreys tili o‘rgatiladi va TOPIK sertifikati olingach, Bakalavr bosqichiga to‘g‘ridan-to‘g me’yorda o‘tasiz.',
    tips: 'Til kursi orqali ketyotgan talabalarga 0 darajadan ham D-4 vizasi berilishini tushuntiring.',
    key_selling_points: [
      'TOPIKSIZ va IELTS’siz 100% D-4 Viza imkoniyati',
      'Universitet hududida intensiv Koreys tili kursi',
      'Til kursidan so‘ng 50% gacha grant yutish imkoniyati',
    ],
  },
  {
    id: 'script-3',
    title: 'E’tiroz: "Ota-onam xavotir olyapti, ruxsat berishmayapti"',
    category: 'E’TIROZLAR_BILAN_ISH',
    customer_objection: 'Ota-onam chet elga yuborishdan xavotirda, u yerda xavfsizlik va sharoitlar qanday bo‘ladi?',
    recommended_answer:
      'Ota-onangizning xavotiri juda o‘rinli. Koreya dunyodagi eng xavfsiz top-3 talik mamlakat hisoblanadi (tungi soat 3 da ham bexavotir ko‘chada yursa bo‘ladi). Biz ota-onangiz bilan shaxsan suhbatlashib, ularga universitet yotoqxonasi, tibbiy sug‘urta va Koreyadagi vakillarimiz aloqasini to‘liq tushuntirib beramiz. Ota-onangizni ofisimizga taklif etsangiz kofe ustida batafsil suhbatlashamiz.',
    tips: 'Ota-onalarni shaxsan ofisga suhbatga chaqirish konversiyani 3 baravar oshiradi.',
    key_selling_points: [
      'Koreya — dunyodagi eng tinch va xavfsiz davlatlardan biri',
      'Talabalar uchun 24/7 tibbiy va huquqiy sug‘urta',
      'Ota-onalar uchun doimiy hisobot va Koreyadagi vakil aloqasi',
    ],
  },
  {
    id: 'script-4',
    title: 'E’tiroz: "Ishlashga ruxsat bormi, harajatlarni qoplay olamanmi?"',
    category: 'UNIVERSITETLAR',
    customer_objection: 'Koreyada o‘qish bilan birga ishlashga ruxsat beriladimi? Oylik daromad qancha bo‘ladi?',
    recommended_answer:
      'Ha, Koreya qonunchiligiga ko‘ra talabalarga haftasiga 20 soat (dam olish kunlari to‘liq) qonuniy ishlashga (Part-time job / Alba) ruxsat beriladi. Soatbay ish haqi o‘rtacha 9,860 - 12,000 KRW ($8-$10). Talabalar bir oyda $1000 - $1500 daromad qilib, o‘z yashash va o‘qish harajatlarini bemalol yopa olishadi.',
    tips: 'D-4 va D-2 vizalarida qonuniy ishlash muddatlarini aniq aytib o‘ting.',
    key_selling_points: [
      'Rasmiy haftasiga 20 soat qonuniy ishlash huquqi',
      'Soatiga kamida $8 - $10 qonuniy eng kam ish haqi',
      'O‘z harajatlarini o‘zi bemalol qoplash imkoniyati',
    ],
  },
];

export const UNIVERSITY_FLASHCARDS_DATA: UniversityFlashcard[] = [
  {
    id: 'univ-1',
    name: 'Hanyang University',
    city: 'Seul (Seoul)',
    tuition_per_year: '$3,200 - $4,500 / semestr',
    grants_info: 'TOPIK 4: 50% Chegirma | TOPIK 5-6: 70% - 100% Grant',
    top_majors: ['Injiniring & IT', 'Biznes Boshqaruvi', 'Kompyuter Injiniringi'],
    visa_type: 'D-2 (Bakalavr/Magistr) & D-4 (Til Kursi)',
    key_highlights: 'Koreyaning eng nufuzli top-5 IT va Injiniring universiteti. Seul markazida joylashgan.',
  },
  {
    id: 'univ-2',
    name: 'Sejong University',
    city: 'Seul (Seoul)',
    tuition_per_year: '$2,800 - $3,800 / semestr',
    grants_info: 'IELTS 5.5: 30% Grant | IELTS 6.5+: 50% - 70% Grant',
    top_majors: ['Mehmonxona va Turizm Boshqaruvi', 'Media & Animatsiya', 'AI & Data Science'],
    visa_type: 'D-2 & D-4 Viza',
    key_highlights: 'Turizm va Mehmonxona menejmenti bo‘yicha Koreyada 1-o‘rinda turuvchi Seul universiteti.',
  },
  {
    id: 'univ-3',
    name: 'Inha University',
    city: 'Incheon (Inchon)',
    tuition_per_year: '$2,600 - $3,500 / semestr',
    grants_info: 'TOPIK 3+: 30% Grant | Xalqaro talabalar uchun maxsus rektor granti',
    top_majors: ['Logistika va Xalqaro Savdo', 'Aviatsiya Injiniringi', 'Dasturlash'],
    visa_type: 'D-2 & D-4 Viza',
    key_highlights: 'Incheon xalqaro aeroporti va dengiz portiga yaqin, logistika bo‘yicha Osiyodagi yetakchi universitet.',
  },
  {
    id: 'univ-4',
    name: 'Kyung Hee University',
    city: 'Seul & Suwon',
    tuition_per_year: '$3,000 - $4,200 / semestr',
    grants_info: 'TOPIK 4+: 50% Grant | GPA 3.5+: 100% Akademik grant',
    top_majors: ['Xalqaro Munosabatlar', 'Tibbiyot & Biotexnologiya', 'Dizayn'],
    visa_type: 'D-2 & D-4 Viza',
    key_highlights: 'Go‘zal qirollik arxitekturasiga ega, xalqaro reytingda top-100 talikka kiruvchi universitet.',
  },
];

export const QUIZ_QUESTIONS_DATA: QuizQuestion[] = [
  {
    id: 'quiz-1',
    module_type: 'SCRIPT',
    related_id: 'script-1',
    question: 'Mijoz "Konsalting to‘lovingiz boshqalarga qaraganda qimmat ekan" desa, birinchi navbatda nima deyish kerak?',
    options: [
      'Duyog‘ini eshitgim kelmayapti, boshqa joyga borib topshiring.',
      'Sizga darhol 50% chegirma beramiz.',
      'Tushunaman, narx muhim. Lekin biz shunchaki hujjat topshirmaymiz, 100% viza kafolati va Koreyada kutib olishgacha to‘liq servis beramiz.',
      'Koreyada o‘qish o‘zi qimmat, shunga chidash kerak.',
    ],
    correct_index: 2,
    explanation: 'Mijoz e’tiroziga qarshi bahslashmasdan, tushunganingizni va konsalting beradigan kafolat va servis qiymatini tushuntirish kerak.',
  },
  {
    id: 'quiz-2',
    module_type: 'SCRIPT',
    related_id: 'script-2',
    question: 'Til bilmaydigan (TOPIKSIZ va IELTS’siz) abituriyent Koreyaga keta oladimi?',
    options: [
      'Yo‘q, umuman keta olmaydi.',
      'Ha, D-4 viza orqali Universitetning intensiv Koreys tili kursiga borib, 1 yilda dil o‘rganishi mumkin.',
      'Faqat Koreyada qarindoshi bo‘lsa ketadi.',
      'Faqat magistratura talabalari keta oladi.',
    ],
    correct_index: 1,
    explanation: 'Til bilmaydigan talabalar D-4 vizasi bilan Til kurslariga topshirishi va 0-darajadan o‘qishni boshlashi mumkin.',
  },
  {
    id: 'quiz-3',
    module_type: 'UNIVERSITY',
    related_id: 'univ-1',
    question: 'Hanyang Universiteti asosan qaysi sohalar bo‘yicha Koreyada top-5 talikka kiradi?',
    options: [
      'Faqat san’at va aktyorlik',
      'Injiniring, IT va Kompyuter texnologiyalari',
      'Faqat qishloq xo‘jaligi',
      'Stomatologiya',
    ],
    correct_index: 1,
    explanation: 'Hanyang University Koreyaning eng nufuzli Injiniring va IT universitetlaridan biridir.',
  },
  {
    id: 'quiz-4',
    module_type: 'UNIVERSITY',
    related_id: 'univ-2',
    question: 'Sejong Universiteti qaysi yo‘nalish bo‘yicha Koreyada 1-o‘rinda turadi?',
    options: [
      'Mehmonxona va Turizm Boshqaruvi (Hospitality & Tourism Management)',
      'Konchilik injiniringi',
      'Fizika va Astronomiya',
      'Avtomobilsozlik',
    ],
    correct_index: 0,
    explanation: 'Sejong University Turizm va Mehmonxona menejmenti bo‘yicha Osiyoda va Koreyada yetakchi hisoblanadi.',
  },
  {
    id: 'quiz-5',
    module_type: 'SCRIPT',
    related_id: 'script-4',
    question: 'Koreyada D-4 va D-2 vizasidagi talabalarga haftasiga qancha soat qonuniy ishlashga ruxsat beriladi?',
    options: [
      'Umuman ishlash taqiqlangan',
      'Haftasiga 20 soat (Dam olish kunlari va ta’tilda to‘liq)',
      'Faqat tunda 5 soat',
      'Haftasiga 60 soat',
    ],
    correct_index: 1,
    explanation: 'Koreya qonunchiligiga muvofiq talabalarga haftasiga 20 soat qonuniy part-time (Alba) ishlash huquqi beriladi.',
  },
];
