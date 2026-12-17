import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { LOGIN_URL } from '../../lib/site';
import { AlertTriangle, Check, Copy, CreditCard, Pencil, Send, ShieldCheck, Trophy } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { ui } from '../layout/admin/adminUi';

export interface TariffItemDetail {
  categoryIndex: number;
  itemIndex: number;
  categoryTitle: string;
  categorySubtitle: string;
  name: string;
  price: string;
  badge?: string;
  includes: string[];
}

interface TariffDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  tariff: TariffItemDetail | null;
  onOpenEditModal?: (tariff: TariffItemDetail) => void;
}

/**
 * Lines in a package's `includes` array are stored with an emoji prefix that
 * marks their kind - a warning, a guarantee, payment terms. The prefix is data
 * (it lives in public.tariff_packages), so it stays; what changes is that the
 * marker now selects an icon and is stripped from the rendered text instead of
 * being shown as an emoji.
 */
export const LINE_KINDS = [
  { marker: '⚠️', label: 'Ogohlantirish', Icon: AlertTriangle, tone: 'bg-amber-50 text-amber-900 ring-amber-600/20', icon: 'text-amber-600' },
  { marker: '🔒', label: 'Kafolat', Icon: ShieldCheck, tone: 'bg-emerald-50 text-emerald-900 ring-emerald-600/20', icon: 'text-emerald-600' },
  { marker: '💳', label: 'To‘lov sharti', Icon: CreditCard, tone: 'bg-brand-tint text-ink ring-brand/20', icon: 'text-brand' },
] as const;

/** Splits a stored line into its kind (if marked) and the text to show. */
export const parseTariffLine = (line: string) => {
  const kind = LINE_KINDS.find((k) => line.startsWith(k.marker));
  return { kind, text: kind ? line.slice(kind.marker.length).trim() : line };
};

/** One service line: a marked line as a tinted callout, anything else as a check-marked row. */
export const TariffLine: React.FC<{ line: string; compact?: boolean }> = ({ line, compact }) => {
  const { kind, text } = parseTariffLine(line);
  if (kind) {
    const Icon = kind.Icon;
    return (
      <li className={`flex items-start gap-2 rounded-lg ring-1 ring-inset ${kind.tone} ${compact ? 'px-2.5 py-1.5 text-[12px]' : 'px-3.5 py-2.5 text-[14px]'} leading-snug`}>
        <Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${kind.icon}`} />
        <span>{text}</span>
      </li>
    );
  }
  return (
    <li className={`flex items-start gap-2 leading-snug text-slate-700 ${compact ? 'text-[13px]' : 'text-[14px]'}`}>
      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand" />
      <span>{text}</span>
    </li>
  );
};

export const TariffDetailModal: React.FC<TariffDetailModalProps> = ({
  isOpen,
  onClose,
  tariff,
  onOpenEditModal,
}) => {
  const { role } = useAuth();
  const canEdit = useCanEdit();
  const [copied, setCopied] = useState(false);

  if (!tariff) return null;

  const isEmployee = role !== 'STUDENT';
  const safeIncludes = Array.isArray(tariff.includes) ? tariff.includes : [];

  const handleCopyText = () => {
    const text = `🇰🇷 DONG-EUN CONSULTING - Tarif Paketi Ma’lumotlari\n\n📌 Dastur: ${tariff.categoryTitle}\n🏆 Paket: ${tariff.name}\n💵 Narxi: ${tariff.price}\n\n📑 Paketga Kiritilgan Xizmatlar:\n${safeIncludes.map((inc) => `✅ ${inc}`).join('\n')}\n\nSavollar bo‘lsa murojaat qiling: +998 87 105-17-70 | +998 95 377-17-70`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendTelegram = () => {
    const text = encodeURIComponent(
      `🇰🇷 DONG-EUN CONSULTING - Tarif Paketi Ma’lumotlari\n\n📌 Dastur: ${tariff.categoryTitle}\n🏆 Paket: ${tariff.name}\n💵 Narxi: ${tariff.price}\n\n📑 Paketga Kiritilgan Xizmatlar:\n${safeIncludes.map((inc) => `✅ ${inc}`).join('\n')}\n\nSavollar bo‘lsa murojaat qiling: +998 87 105-17-70 | +998 95 377-17-70`
    );
    // The url parameter carries ':' and '/', so it is encoded like any other
    // query value rather than pasted in raw.
    const loginUrl = encodeURIComponent(LOGIN_URL);
    window.open(`https://t.me/share/url?url=${loginUrl}&text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-ink">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
            <Trophy className="h-4 w-4" />
          </span>
          <span className="truncate">{tariff.name}</span>
        </span>
      }
      maxWidth="2xl"
    >
      <div className="font-display space-y-5 text-ink">
        {/* Package and price */}
        <div className="flex flex-col gap-4 rounded-2xl bg-canvas p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-brand">{tariff.categoryTitle}</p>
            {tariff.categorySubtitle && <p className="mt-0.5 text-[13px] text-slate-500">{tariff.categorySubtitle}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[18px] font-bold">{tariff.name}</span>
              {tariff.badge && (
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-[12px] font-semibold text-white">{tariff.badge}</span>
              )}
            </p>
          </div>
          <p className="text-[2rem] font-extrabold leading-none tracking-[-0.02em] text-brand tabular-nums">{tariff.price}</p>
        </div>

        {/* Services */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold">Paketga nimalar kiradi</h3>
            {isEmployee && canEdit && onOpenEditModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditModal(tariff);
                }}
                className={ui.secondaryButton}
              >
                <Pencil className="h-4 w-4" />
                Tahrirlash
              </button>
            )}
          </div>
          {safeIncludes.length === 0 ? (
            <p className="text-[14px] text-slate-500">Xizmatlar ro‘yxati kiritilmagan.</p>
          ) : (
            <ul className="space-y-2">
              {safeIncludes.map((inc, idx) => (
                <TariffLine key={idx} line={inc} />
              ))}
            </ul>
          )}
        </section>

        {/* Sales tip */}
        <p className="rounded-xl bg-brand-tint px-4 py-3 text-[14px] leading-relaxed text-ink">
          <span className="font-semibold">Mijozga tushuntiring:</span> {tariff.name} ({tariff.price}) paketi shartnoma asosida bajariladi.
          Hujjatlar topshirig‘i va viza ko‘magi uchun DONG-EUN CONSULTING to‘liq javobgar.
        </p>

        {/* Share */}
        <div className="flex flex-col gap-2 border-t border-line-soft pt-4 sm:flex-row">
          <button type="button" onClick={handleCopyText} className={`${ui.secondaryButton} h-10 flex-1`}>
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Nusxalandi' : 'Ma’lumotni nusxalash'}
          </button>
          <button type="button" onClick={handleSendTelegram} className={`${ui.secondaryButton} h-10 flex-1`}>
            <Send className="h-4 w-4 text-brand" />
            Telegram orqali yuborish
          </button>
        </div>
      </div>
    </Modal>
  );
};
