import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Camera, CheckCircle2, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAvatarUrl } from '../../hooks/useAvatarUrl';

interface ProfileAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** What the avatars bucket accepts (rls_policies.sql, section 11). */
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Picks a new profile photo. Nothing is uploaded until "Rasmni Saqlash":
 * the preview is a local blob: URL, and updateUserAvatar() then puts the file
 * in the private avatars bucket and stores only its path.
 */
export const ProfileAvatarModal: React.FC<ProfileAvatarModalProps> = ({ isOpen, onClose }) => {
  const { user, updateUserAvatar } = useAuth();
  const currentUrl = useAvatarUrl(user?.avatar_url);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);

  const fullName = user?.full_name || 'Foydalanuvchi';
  const role = user?.role || 'XODIM';
  const initialLetter = fullName.charAt(0);

  // Start clean each time the dialog opens, and release the blob URL after.
  useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setErrorMsg('');
  }, [isOpen]);
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const picked = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked again after an error
    if (!picked) return;

    if (!ACCEPTED_TYPES.includes(picked.type)) {
      setErrorMsg('Faqat JPG, PNG yoki WEBP rasm yuklash mumkin.');
      return;
    }
    if (picked.size > MAX_BYTES) {
      setErrorMsg('Rasm hajmi 2 MB dan oshmasligi kerak.');
      return;
    }
    setFile(picked);
  };

  const handleSave = async () => {
    if (!file) return;
    setBusy('save');
    const { error } = await updateUserAvatar(file);
    setBusy(null);
    if (error) return setErrorMsg(`Rasm saqlanmadi: ${error}`);
    onClose();
  };

  const handleRemove = async () => {
    setBusy('remove');
    const { error } = await updateUserAvatar(null);
    setBusy(null);
    if (error) return setErrorMsg(`Rasm o‘chirilmadi: ${error}`);
    onClose();
  };

  const shown = previewUrl || currentUrl;
  const fileInput = (
    <input type="file" accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={handleFileChange} disabled={!!busy} />
  );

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
            {shown ? (
              <img
                src={shown}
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
              <span className="sr-only">Rasm tanlash</span>
              {fileInput}
            </label>
          </div>

          <h3 className="text-base font-black text-white mt-3">{fullName}</h3>
          <p className="text-xs text-sky-400 font-bold uppercase tracking-wider">{role} PROFILI</p>
          {file && <p className="mt-2 text-[11px] font-semibold text-emerald-300">Yangi rasm tanlandi — saqlash uchun pastdagi tugmani bosing</p>}
        </div>

        {errorMsg && (
          <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-200 font-semibold text-center">
            {errorMsg}
          </div>
        )}

        <label className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 border-2 border-dashed border-slate-300 hover:border-dongeun-royal p-3 rounded-xl cursor-pointer transition-all text-slate-700 font-bold text-xs">
          <Upload className="w-4 h-4 text-dongeun-royal" />
          <span>Kompyuter yoki telefondan rasm tanlang (JPG, PNG, WEBP · 2 MB gacha)</span>
          {fileInput}
        </label>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          {user?.avatar_url && !file ? (
            <button
              type="button"
              onClick={handleRemove}
              disabled={!!busy}
              className="text-red-600 hover:text-red-800 text-xs font-bold flex items-center gap-1 bg-red-50 px-3 py-2 rounded-xl border border-red-200 disabled:opacity-60 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{busy === 'remove' ? 'O‘chirilmoqda…' : 'Rasmni O‘chirish'}</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose} disabled={!!busy}>
              Bekor Qilish
            </Button>
            <Button
              variant="success"
              type="button"
              onClick={handleSave}
              disabled={!file || !!busy}
              isLoading={busy === 'save'}
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              Rasmni Saqlash
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
