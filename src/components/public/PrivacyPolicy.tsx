import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, X } from 'lucide-react';

/*
 * Maxfiylik siyosati. Matn kompaniya tomonidan berilgan; o‘zgartirilsa, shu
 * yerda yangilanadi. Har bir band - oddiy matn yoki ro‘yxat.
 */
type Clause = { n: string; text: string; list?: string[] };
type Section = { title: string; clauses: Clause[] };

export const PRIVACY_POLICY_TITLE = 'Maxfiylik siyosati va shaxsga doir ma’lumotlarga ishlov berish tartibi';

const SECTIONS: Section[] = [
  {
    title: '1. Umumiy qoidalar',
    clauses: [
      {
        n: '1.1',
        text: 'Mazkur siyosat dongeunconsulting.com veb-saytida (keyingi o‘rinlarda – «Sayt») Foydalanuvchining shaxsga doir ma’lumotlariga ishlov berish va ularning maxfiyligini ta’minlash tartibini belgilaydi. Mazkur qoidalar O‘zbekiston Respublikasining «Shaxsga doir ma’lumotlar to‘g‘risida»gi Qonuni va boshqa qonun hujjatlariga muvofiq ishlab chiqilgan.',
      },
      {
        n: '1.2',
        text: 'Foydalanuvchi maxsus belgi qo‘yish hamda Saytdan foydalanish orqali mazkur siyosat shartlari bilan tanishganligini va o‘z shaxsga doir ma’lumotlariga ishlov berilishiga rozilik bildirganligini tasdiqlaydi. Rozilikni yozma shaklda rasmiylashtirish talab etilmaydi.',
      },
    ],
  },
  {
    title: '2. Ishlov beriladigan ma’lumotlar',
    clauses: [
      {
        n: '2.1',
        text: 'Xizmat ko‘rsatuvchi quyidagi ma’lumotlarga ishlov berishi mumkin: F.I.Sh., tug‘ilgan sanasi, telefon raqami, elektron pochta manzili, pasport ma’lumotlari, shuningdek, xorijdagi ta’lim muassasasiga qabul qilish uchun zarur bo‘lgan boshqa hujjatlar va ma’lumotlar (ta’lim to‘g‘risidagi hujjatlar va boshqalar).',
      },
      {
        n: '2.2',
        text: 'Saytdan foydalanish jarayonida cookie-fayllar orqali texnik ma’lumotlar (qurilma, brauzer, IP-manzil) ham yig‘ilishi mumkin.',
      },
    ],
  },
  {
    title: '3. Ishlov berish maqsadlari',
    clauses: [
      {
        n: '3.1',
        text: 'Xizmat ko‘rsatuvchi shaxsga doir ma’lumotlarga quyidagi maqsadlarda ishlov beradi:',
        list: [
          'Foydalanuvchiga Saytga kirish imkonini berish va uning hujjatlari holatini kuzatishni ta’minlash;',
          'Foydalanuvchi bilan tuzilgan shartnoma bo‘yicha majburiyatlarni bajarish, shu jumladan konsalting xizmatlarini ko‘rsatish;',
          'Foydalanuvchiga xabarnomalarni elektron pochta, SMS yoki push-xabarnomalar orqali yuborish;',
          'Foydalanuvchidan fikr-mulohaza olish, Sayt ishini baholash va takomillashtirish;',
          'qonun hujjatlari talablarini bajarish.',
        ],
      },
    ],
  },
  {
    title: '4. Maxfiylik va himoya choralari',
    clauses: [
      {
        n: '4.1',
        text: 'Taqdim etilgan barcha shaxsga doir ma’lumotlarga ishlov berish va ularni saqlash O‘zbekiston Respublikasi qonun hujjatlariga muvofiq amalga oshiriladi, barcha axborotning maxfiyligi ta’minlanadi.',
      },
      {
        n: '4.2',
        text: 'Xizmat ko‘rsatuvchi ma’lumotlardan ruxsatsiz foydalanish, ularni o‘zgartirish, oshkor qilish yoki yo‘q qilishdan himoya qilish uchun zarur huquqiy, tashkiliy va texnik choralarni ko‘radi.',
      },
      {
        n: '4.3',
        text: 'Ma’lumotlardan faqat o‘z vazifalarini bajarish uchun zarur bo‘lgan xodimlar ulardan foydalanish huquqiga ega. Ular maxfiylikni saqlash majburiyatini oladilar.',
      },
    ],
  },
  {
    title: '5. Ma’lumotlarni uchinchi shaxslarga berish',
    clauses: [
      {
        n: '5.1',
        text: 'Foydalanuvchining ma’lumotlari uchinchi shaxslarga quyidagi hollardagina beriladi:',
        list: [
          'Foydalanuvchining roziligi bilan, shu jumladan hujjatlarni qabul qilish uchun xorijdagi oliy ta’lim muassasalariga yuborish maqsadida;',
          'xizmatlar ko‘rsatilishida ishtirok etuvchi xodimlar, agentlar, pudratchilar va affillangan shaxslarga, ular uchun ma’lumotlar zarur bo‘lgan hajmda;',
          'sud va boshqa vakolatli organlarning qonuniy talabiga binoan.',
        ],
      },
      {
        n: '5.2',
        text: 'Qonun talablariga muvofiq ma’lumotlarning oshkor etilishi maxfiylik majburiyatlarining buzilishi hisoblanmaydi.',
      },
      {
        n: '5.3',
        text: 'Ma’lumotlar chet elga uzatilganda Xizmat ko‘rsatuvchi qonun hujjatlarida belgilangan talablarga rioya qiladi.',
      },
    ],
  },
  {
    title: '6. Saqlash muddati',
    clauses: [
      {
        n: '6.1',
        text: 'Shaxsga doir ma’lumotlar ishlov berish maqsadlariga erishish uchun zarur bo‘lgan muddat davomida, shuningdek qonun hujjatlarida belgilangan muddatlarda saqlanadi. Maqsadlarga erishilgach yoki Foydalanuvchi talabiga ko‘ra ma’lumotlar qonunda belgilangan tartibda yo‘q qilinadi yoki yo‘q qilinishi ta’minlanadi.',
      },
    ],
  },
  {
    title: '7. Foydalanuvchining huquqlari',
    clauses: [
      {
        n: '7.1',
        text: 'Foydalanuvchi qonun hujjatlariga muvofiq quyidagi huquqlarga ega: o‘z ma’lumotlariga ishlov berilishi haqida ma’lumot olish; ma’lumotlarini to‘ldirish, tuzatish yoki yangilashni talab qilish; ma’lumotlarini yo‘q qilishni talab qilish; rozilikni qaytarib olish.',
      },
      {
        n: '7.2',
        text: 'Rozilik qaytarib olingan taqdirda, Foydalanuvchi hujjatlarini monitoring qilishda va unga xizmatlar ko‘rsatilishida cheklanishi mumkin.',
      },
    ],
  },
  {
    title: '8. Foydalanuvchining javobgarligi',
    clauses: [
      {
        n: '8.1',
        text: 'Foydalanuvchi o‘z akkaunti ma’lumotlari hamda unga kirish uchun zarur bo‘lgan elektron pochta va parol, o‘zining qurilmasi va telefon raqamining xavfsizligi uchun javobgardir. Foydalanuvchi bu ma’lumotlarni uchinchi shaxslarga bermasligi shart.',
      },
      {
        n: '8.2',
        text: 'Xizmat ko‘rsatuvchi Foydalanuvchi tomonidan mazkur talablar buzilishi oqibatida ma’lumotlarning yo‘qolishi yoki oshkor bo‘lishi uchun javobgar emas.',
      },
      {
        n: '8.3',
        text: 'Foydalanuvchi akkauntidan ruxsatsiz foydalanilishi yoki zararli dasturlar ishlatilishi haqida shubha tug‘ilsa, Xizmat ko‘rsatuvchi Saytga kirishni bir tomonlama cheklash huquqiga ega.',
      },
    ],
  },
];

/** The full policy text. */
export const PrivacyPolicyText: React.FC = () => (
  <div className="space-y-6">
    {SECTIONS.map((s) => (
      <section key={s.title}>
        <h3 className="text-[15px] font-bold text-ink">{s.title}</h3>
        <div className="mt-2 space-y-2.5">
          {s.clauses.map((c) => (
            <div key={c.n} className="text-[14px] leading-relaxed text-slate-700">
              <p className="text-slate-700">
                <span className="font-semibold text-ink">{c.n}.</span> {c.text}
              </p>
              {c.list && (
                <ul className="mt-1.5 list-disc space-y-1 pl-6 marker:text-slate-400">
                  {c.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    ))}
  </div>
);

/**
 * Tracks how far a scrolling box has been read. Attach `bodyRef` and
 * `onScroll={measure}` to the box; call `measure()` once it is visible, since
 * on a tall screen the text may fit with nothing to scroll. Once the end is
 * reached it stays reached.
 */
export const useReadToEnd = () => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [progress, setProgress] = useState(0);

  const measure = () => {
    const el = bodyRef.current;
    if (!el) return;
    const scrollable = el.scrollHeight - el.clientHeight;
    // A few pixels of slack: zoom and fractional pixels can stop just short.
    if (scrollable <= 8) {
      setProgress(1);
      setReachedEnd(true);
      return;
    }
    setProgress(Math.min(1, el.scrollTop / scrollable));
    if (el.scrollTop >= scrollable - 8) setReachedEnd(true);
  };

  return { bodyRef, measure, reachedEnd, progress };
};

/** A thin bar showing how much of the policy has been scrolled through. */
export const ReadProgress: React.FC<{ progress: number }> = ({ progress }) => (
  <div
    className="h-1 shrink-0 bg-line"
    role="progressbar"
    aria-label="O‘qilgan qism"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(progress * 100)}
  >
    <div className="h-full bg-brand transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
  </div>
);

/**
 * The policy in a modal. A native <dialog>: Esc closes it, focus stays inside,
 * and the survey underneath keeps its answers. With onAccept, the accept
 * button stays locked until the text has been scrolled to the end.
 */
export const PrivacyPolicyDialog: React.FC<{ open: boolean; onClose: () => void; onAccept?: () => void }> = ({
  open,
  onClose,
  onAccept,
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  // Once reached, the end stays reached: reopening does not lock the button again.
  const { bodyRef, measure, reachedEnd, progress } = useReadToEnd();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // The text may fit without scrolling on a tall screen.
      requestAnimationFrame(measure);
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="privacy-title"
      className="font-display m-auto w-[min(44rem,calc(100vw-1.5rem))] max-h-[min(90dvh,52rem)] overflow-hidden rounded-3xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[min(90dvh,52rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
          <h2 id="privacy-title" className="text-lg font-extrabold leading-snug tracking-[-0.01em] text-ink">
            {PRIVACY_POLICY_TITLE}
          </h2>
          <button
            type="button"
            onClick={onClose}
            title="Yopish"
            aria-label="Yopish"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {onAccept && <ReadProgress progress={progress} />}

        <div ref={bodyRef} onScroll={measure} className="overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          <PrivacyPolicyText />
        </div>

        <footer className="flex flex-col-reverse items-stretch gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
          {onAccept ? (
            <>
              {!reachedEnd && (
                <p className="flex items-center justify-center gap-1.5 text-[13px] font-medium text-slate-500 sm:mr-auto">
                  <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
                  Tasdiqlash uchun matnni oxirigacha o‘qing
                </p>
              )}
              <button
                type="button"
                onClick={onAccept}
                disabled={!reachedEnd}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-hover active:bg-brand-press disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-brand cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
              >
                Tanishdim va roziman
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line-strong bg-white px-6 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
            >
              Yopish
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
};
