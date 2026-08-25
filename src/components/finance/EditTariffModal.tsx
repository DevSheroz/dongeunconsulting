import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Award, Plus, Trash2, CheckCircle2, DollarSign } from 'lucide-react';

export interface EditableTariff {
  categoryIndex: number;
  itemIndex: number;
  categoryTitle: string;
  name: string;
  price: string;
  badge?: string;
  includes: string[];
}

interface EditTariffModalProps {
  isOpen: boolean;
  onClose: () => void;
  tariff?: EditableTariff | null;
  onSave: (categoryIndex: number, itemIndex: number, updated: { name: string; price: string; badge?: string; includes: string[] }) => void;
}

export const EditTariffModal: React.FC<EditTariffModalProps> = ({
  isOpen,
  onClose,
  tariff,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [includes, setIncludes] = useState<string[]>([]);
  const [newIncludeText, setNewIncludeText] = useState('');

  useEffect(() => {
    if (tariff) {
      setName(tariff.name || '');
      setPrice(tariff.price || '');
      setBadge(tariff.badge || '');
      setIncludes(Array.isArray(tariff.includes) ? [...tariff.includes] : []);
    }
  }, [tariff]);

  if (!tariff) return null;

  const handleAddInclude = () => {
    if (newIncludeText.trim()) {
      setIncludes((prev) => [...prev, newIncludeText.trim()]);
      setNewIncludeText('');
    }
  };

  const handleRemoveInclude = (idx: number) => {
    setIncludes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price.trim()) {
      alert('Iltimos, Paket Nomi va Narxini kiriting!');
      return;
    }

    onSave(tariff.categoryIndex, tariff.itemIndex, {
      name: name.trim(),
      price: price.trim(),
      badge: badge.trim() || undefined,
      includes,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`✏️ TARIF PAKETINI TAHRIRLASH — ${tariff.categoryTitle}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {tariff.categoryTitle.includes('ELECTRON VIZA') || tariff.categoryTitle.includes('Electron') ? (
          <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-950 font-bold leading-relaxed text-xs shadow-xs">
            ⚡ <strong>ELECTRON VIZA MUSTASNO TARIF:</strong> Ushbu <u>"{name}"</u> tarifi alohida mustaqil paket bo‘lib, o‘zgartirishlar faqat Electron Viza bo‘limida saqlanadi!
          </div>
        ) : (
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-950 font-bold leading-relaxed text-xs shadow-xs">
            ⚡ <strong>NOM BO‘YICHA GLOBAL QOLIP:</strong> Ushbu <u>"{name}"</u> tarifini o‘zgartirishingiz bilan barcha oddiy bo‘limlardagi shu nomli tariflar bir lahzada o‘zgaradi (Electron Viza bundan mustasno).
          </div>
        )}

        {/* Form Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <Input
            label="Paket Nomi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masalan: Premium Paket, Standard Paket..."
            required
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Paket Narxi"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Masalan: $1,800 yoki $3,500"
            required
            className="bg-white font-extrabold text-dongeun-royal"
          />

          <div className="col-span-1 sm:col-span-2">
            <Input
              label="Badge Nishoni (Ixtiyoriy)"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Masalan: Top Paket, VIP, Aksiya..."
              className="bg-white font-medium text-slate-900"
            />
          </div>
        </div>

        {/* Included Services List Editor */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Paketga Kiritilgan Xizmatlar Ro‘yxati:
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {includes.map((inc, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                <span className="font-semibold text-slate-800 text-xs truncate">✅ {inc}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveInclude(idx)}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Feature Line */}
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              placeholder="Yangi xizmat yoki imkoniyat kiritish..."
              value={newIncludeText}
              onChange={(e) => setNewIncludeText(e.target.value)}
              className="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-1.5 focus:outline-none focus:border-dongeun-royal"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddInclude();
                }
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAddInclude} icon={<Plus className="w-3.5 h-3.5" />}>
              Qo‘shish
            </Button>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-semibold italic">
            O‘zgarishlar barcha xodimlarda real-vaqt rejimida saqlanadi.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button variant="primary" type="submit" icon={<CheckCircle2 className="w-4 h-4" />}>
              Saqlash & Yangilash
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
