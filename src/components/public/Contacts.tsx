import React from 'react';
import { Instagram, Phone, Send } from 'lucide-react';

export const PHONES = [
  { href: 'tel:+998871051770', label: '+998 87 105-17-70' },
  { href: 'tel:+998953771770', label: '+998 95 377-17-70' },
];

/** Phones and social links, on the brand panel (`onBrand`) or on a light page. */
export const Contacts: React.FC<{ onBrand: boolean }> = ({ onBrand }) => {
  const link = onBrand
    ? 'text-white/85 hover:text-white'
    : 'text-ink hover:text-brand';
  const ring = onBrand ? 'focus-visible:ring-white/60' : 'focus-visible:ring-brand/40';
  const item = `inline-flex items-center gap-2 rounded-md text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 ${ring} ${link}`;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      {PHONES.map((p) => (
        <a key={p.href} href={p.href} className={`${item} tabular-nums`}>
          <Phone className="w-4 h-4 opacity-70" />
          {p.label}
        </a>
      ))}
      <a href="https://t.me/DongEunConsulting_Fergana" target="_blank" rel="noopener noreferrer" className={item}>
        <Send className="w-4 h-4 opacity-70" />
        Telegram
      </a>
      <a href="https://instagram.com/dongeunconsulting" target="_blank" rel="noopener noreferrer" className={item}>
        <Instagram className="w-4 h-4 opacity-70" />
        Instagram
      </a>
    </div>
  );
};
