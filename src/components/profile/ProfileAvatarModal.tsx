import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Camera, CheckCircle2, Image as ImageIcon, Sparkles, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface ProfileAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256',
];

export const ProfileAvatarModal: React.FC<ProfileAvatarModalProps> = ({ isOpen, onClose }) => {
  const { user, updateUserAvatar } = useAuth();
  const [previewUrl, setPreviewUrl] = useState<string>(user?.avatar_url || '');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const fullName = user?.full_name || 'Foydalanuvchi';
  const role = user?.role || 'XODIM';
  const initialLetter = fullName.charAt(0);

  // File Upload Handler (Base64 conversion)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Iltimos, faqat rasm faylini yuklang (JPG, PNG, WEBP)!');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Rasm hajmi 5 MB dan oshmasligi kerak!');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    updateUserAvatar(previewUrl);
    alert('✅ Profil rasmingiz muvaffaqiyatli saqlandi!');
    onClose();
  };

  const handleRemove = () => {
    setPreviewUrl('');
    updateUserAvatar('');
    alert('🗑️ Profil rasmi o‘chirildi va boshlang‘ich harfli avatarga qaytarildi.');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={<><ImageIcon className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> Profil Rasmini O‘zgartirish</>}
      maxWidth="md"
    >
      <div className="space-y-6 text-xs text-slate-800">
        {/* Current & New Avatar Preview Box */}
        <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl border border-slate-800 shadow-xl text-center">
          <div className="relative group">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={fullName}
                className="w-28 h-28 rounded-full object-cover border-4 border-sky-400 shadow-2xl transition-transform group-hover:scale-105"
              />
            ) : (
              <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-dongeun-navy via-slate-800 to-dongeun-royal text-white text-4xl font-black flex items-center justify-center border-4 border-sky-400/50 shadow-2xl">
                {initialLetter}
              </div>
            )}

            <label className="absolute bottom-0 right-0 bg-emerald-500 hover:bg-emerald-600 text-white p-2.5 rounded-full shadow-lg cursor-pointer transition-all hover:scale-110 border-2 border-slate-900">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>

          <h3 className="text-base font-black text-white mt-3">{fullName}</h3>
          <p className="text-xs text-sky-400 font-bold uppercase tracking-wider">{role} PROFILI</p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-200 font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {/* Upload Buttons & Options */}
        <div className="space-y-3">
          <label className="block text-[11px] font-extrabold text-slate-900 uppercase">
            1. Kompyuter yoki Telefondan Rasm Yuklang:
          </label>
          <div className="flex gap-2">
            <label className="flex-1 flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 border-2 border-dashed border-slate-300 hover:border-dongeun-royal p-3 rounded-xl cursor-pointer transition-all text-slate-700 font-bold text-xs">
              <Upload className="w-4 h-4 text-dongeun-royal" />
              <span className="inline-flex items-center gap-1.5"><Camera className="w-4 h-4" /> Fayl Tanlash (JPG, PNG, WEBP)</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>
        </div>

        {/* Preset Sample Avatars */}
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <label className="block text-[11px] font-bold text-slate-700 uppercase flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>2. Yoki Tayyor Rasmlardan Birini Tanlang:</span>
          </label>
          <div className="flex items-center gap-3 overflow-x-auto py-1">
            {DEFAULT_AVATAR_PRESETS.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Preset ${idx + 1}`}
                onClick={() => setPreviewUrl(url)}
                className={`w-12 h-12 rounded-full object-cover border-2 cursor-pointer transition-all hover:scale-110 ${
                  previewUrl === url ? 'border-emerald-500 ring-2 ring-emerald-300 scale-105' : 'border-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          {user?.avatar_url ? (
            <button
              type="button"
              onClick={handleRemove}
              className="text-red-600 hover:text-red-800 text-xs font-bold flex items-center gap-1 bg-red-50 px-3 py-2 rounded-xl border border-red-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Rasmni O‘chirish</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor Qilish
            </Button>
            <Button variant="success" type="button" onClick={handleSave} icon={<CheckCircle2 className="w-4 h-4" />}>
              Rasmni Saqlash
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
