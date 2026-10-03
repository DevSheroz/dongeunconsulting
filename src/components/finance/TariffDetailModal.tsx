import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { LOGIN_URL } from '../../lib/site';
import { Button } from '../common/Button';
import { AlertTriangle, Check, Copy, CreditCard, Dot, Pencil, Send, ShieldCheck, Trophy } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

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
const LINE_KINDS = [
  { marker: '⚠️', Icon: AlertTriangle, className: 'bg-amber-50 border-amber-300 text-amber-950 font-bold' },
  { marker: '🔒', Icon: ShieldCheck, className: 'bg-emerald-50 border-emerald-300 text-emerald-950 font-extrabold' },
  { marker: '💳', Icon: CreditCard, className: 'bg-blue-50 border-blue-300 text-blue-950 font-black' },
] as const;

export const TariffDetailModal: React.FC<TariffDetailModalProps> = ({
  isOpen,
  onClose,
  tariff,
  onOpenEditModal,
}) => {
  const { role } = useAuth();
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
      title={<><Trophy className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> TARIF PAKETI BATAFSIL MA’LUMOTLARI</>}
      maxWidth="lg"
    >
      <div className="space-y-5 text-xs text-slate-800">
        {/* Package Header Banner */}
        <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-5 rounded-2xl shadow-xl border border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase bg-sky-400/20 text-sky-300 px-2 py-0.5 rounded border border-sky-400/30">
                {tariff.categoryTitle}
              </span>
              {tariff.badge && (
                <span className="text-[9px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                  {tariff.badge}
                </span>
              )}
            </div>
            <h3 className="text-lg font-black text-white mt-1.5">{tariff.name}</h3>
            <p className="text-xs text-slate-300 mt-0.5">{tariff.categorySubtitle}</p>
          </div>

          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Paket Narxi:</div>
            <div className="text-2xl font-black text-white drop-shadow-md">{tariff.price}</div>
          </div>
        </div>

        {/* Included Services List */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              <span>Paketga Kiritilgan Barcha Xizmat va Imkoniyatlar:</span>
            </h4>

            {/* Edit Button for Employees ONLY */}
            {isEmployee && onOpenEditModal && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenEditModal(tariff);
                }}
                className="text-xs border-dongeun-royal/30 text-dongeun-royal hover:bg-blue-50 font-bold"
              >
                <Pencil className="w-3.5 h-3.5" /> Paketni Tahrirlash
              </Button>
            )}
          </div>

          <ul className="space-y-2 text-xs">
            {safeIncludes.map((inc, idx) => {
              const kind = LINE_KINDS.find((k) => inc.startsWith(k.marker));
              if (kind) {
                const Icon = kind.Icon;
                return (
                  <li key={idx} className={`p-3.5 rounded-xl border leading-relaxed shadow-xs flex items-start gap-2 ${kind.className}`}>
                    <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{inc.slice(kind.marker.length).trim()}</span>
                  </li>
                );
              }
              return (
                <li key={idx} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-start gap-2">
                  <Dot className="w-4 h-4 flex-shrink-0 mt-0.5 text-slate-400" />
                  <span className="font-semibold text-slate-800 leading-snug">{inc}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Consultant Sales Guide */}
        <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 space-y-2 text-blue-900">
          <div className="font-extrabold text-xs text-blue-950 uppercase tracking-wider">
            <span>Konsultant va Sotuvchi Uchun Maslahat:</span>
          </div>
          <p className="text-xs font-normal leading-relaxed text-blue-900">
            Talabaga ushbu <strong>{tariff.name} ({tariff.price})</strong> paketining kafolatli shartnoma asosida bajarilishini, barcha hujjatlar topshirig‘i va viza ko‘magi DONG-EUN CONSULTING kompaniyasi tomonidan 100% mas’uliyat bilan amalga oshirilishini tushuntiring.
          </p>
        </div>

        {/* Quick Action Share Buttons */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleCopyText}
            icon={copied
              ? <Check className="w-3.5 h-3.5 text-emerald-600" />
              : <Copy className="w-3.5 h-3.5 text-slate-600" />}
            className="flex-1 text-xs justify-center"
          >
            {copied ? 'Nusxalandi!' : 'Tarif Ma’lumotlarini Nusxalash'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleSendTelegram}
            icon={<Send className="w-3.5 h-3.5 text-blue-500" />}
            className="flex-1 text-xs justify-center border-blue-200 bg-blue-50/50 text-blue-800 font-bold"
          >
            Telegram Orqali Talabaga Yuborish
          </Button>
        </div>
      </div>
    </Modal>
  );
};
