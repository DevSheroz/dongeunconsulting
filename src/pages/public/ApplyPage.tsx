import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ConsultationForm } from '../../components/public/ConsultationForm';
import { Contacts } from '../../components/public/Contacts';
import { LOGIN_URL } from '../../lib/site';
import logoShield from '../../assets/logo-shield.webp';

/** apply.dongeunconsulting.com serves only this page (see App.tsx). */
export const isApplyHost = () =>
  typeof window !== 'undefined' && window.location.hostname.startsWith('apply.');

const NEXT_STEPS = [
  { title: 'So‘rovnomani to‘ldirasiz', text: 'Olti qisqa qadam, taxminan uch daqiqa.' },
  { title: 'Mutaxassis qo‘ng‘iroq qiladi', text: 'Ko‘rsatgan raqamingizga, javoblaringizni o‘qib chiqqan holda.' },
  { title: 'Rejangizni tuzamiz', text: 'Universitet, dastur, hujjatlar va viza - qadam-baqadam.' },
];

/**
 * The public consultation page. It used to be a dialog on /login, reachable
 * only by opening the login page and pressing a button; now it has an address
 * of its own to share in ads, bios and messages.
 */
export const ApplyPage: React.FC = () => {
  useEffect(() => {
    const previous = document.title;
    document.title = 'Bepul maslahat - DONG-EUN CONSULTING';
    return () => {
      document.title = previous;
    };
  }, []);

  // On the apply host there is no /login route; send students to the main site.
  const loginLink = isApplyHost() ? (
    <a href={LOGIN_URL} className={loginLinkClass}>
      Talaba kabinetiga kirish
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
    </a>
  ) : (
    <Link to="/login" className={loginLinkClass}>
      Talaba kabinetiga kirish
      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );

  return (
    <div className="font-display min-h-[100dvh] w-full bg-canvas text-ink lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      {/* Brand panel: a compact header on phones, a sticky column on desktop.
          index.css colours every h1 and p directly, so each one here names
          its own white - inheriting from the panel is not enough. */}
      <aside className="relative isolate overflow-hidden bg-brand text-white lg:sticky lg:top-0 lg:h-[100dvh]">
        <span
          aria-hidden="true"
          className="font-hangul pointer-events-none absolute -z-10 select-none whitespace-nowrap leading-none text-white/[0.06] -right-4 -bottom-6 text-[7rem] sm:text-[9rem] lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:right-2 lg:[writing-mode:vertical-rl] lg:text-[11rem]"
        >
          동은
        </span>

        <div className="flex h-full flex-col px-5 pt-5 pb-7 sm:px-8 lg:px-12 lg:py-12">
          <div className="flex items-center gap-3.5 lg:gap-4">
            <img src={logoShield} alt="" width={171} height={240} className="h-12 w-auto sm:h-14 lg:h-20" />
            <span className="h-10 w-px bg-white/40 lg:h-14" aria-hidden="true" />
            <div className="leading-none">
              <p className="text-lg font-extrabold leading-none tracking-[0.02em] text-white sm:text-xl lg:text-2xl">DONG-EUN</p>
              <p className="mt-1 text-sm font-medium leading-none tracking-[0.08em] text-white sm:text-base lg:text-lg">CONSULTING</p>
            </div>
          </div>

          <div className="de-rise mt-6 max-w-md lg:my-auto">
            <h1 className="text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] text-white sm:text-[2.1rem] lg:text-[2.75rem]">
              Koreyada o‘qish uchun bepul maslahat
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75 lg:text-base">
              Javoblaringiz asosida sizga mos universitet va dasturni birga tanlaymiz.
            </p>

            {/* What happens after sending - a real sequence, so it is numbered */}
            <ol className="mt-8 hidden space-y-5 lg:block">
              {NEXT_STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-white/[0.14] text-[14px] font-bold text-white ring-1 ring-inset ring-white/25">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-bold text-white">{s.title}</p>
                    <p className="mt-0.5 text-[14px] leading-relaxed text-white/70">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="hidden lg:block">
            <Contacts onBrand />
          </div>
        </div>
      </aside>

      <main className="px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-14">
        <div className="mx-auto w-full max-w-2xl">
          <ConsultationForm />

          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="lg:hidden">
              <Contacts onBrand={false} />
            </div>
            <div className="sm:ml-auto">{loginLink}</div>
          </div>
        </div>
      </main>
    </div>
  );
};

const loginLinkClass =
  'group inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-slate-600 transition-colors hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40';
