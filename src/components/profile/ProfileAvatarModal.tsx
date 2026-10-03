import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { CheckCircle2, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAvatarUrl } from '../../hooks/useAvatarUrl';
import { initials, roleBadgeClass, ui } from '../layout/admin/adminUi';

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
  const [dragging, setDragging] = useState(false);

  const fullName = user?.full_name || 'Foydalanuvchi';
  const role = user?.role || 'XODIM';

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

  // Shared by the file input and drag-and-drop.
  const pick = (picked?: File) => {
    setErrorMsg('');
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked again after an error
    pick(picked);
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
      title={
        <span className="font-display inline-flex items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
            <ImageIcon className="h-4 w-4" />
          </span>
          Profil rasmi
        </span>
      }
      maxWidth="md"
    >
      <div className="font-display space-y-5 text-[#0F1B3D]">
        <div className="flex items-center gap-4">
          {shown ? (
            <img
              src={shown}
              alt={fullName}
              className="h-20 w-20 flex-shrink-0 rounded-full object-cover ring-4 ring-[#EEF2FC]"
            />
          ) : (
            <span className="grid h-20 w-20 flex-shrink-0 place-items-center rounded-full bg-[#1A47B8] text-2xl font-extrabold text-white ring-4 ring-[#EEF2FC]">
              {initials(fullName)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold">{fullName}</p>
            <span className={`mt-1 ${roleBadgeClass(user?.role)}`}>{role}</span>
            {file && <p className="mt-2 text-[12px] font-semibold text-[#1A47B8]">Yangi rasm - saqlashni unutmang</p>}
          </div>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!busy) pick(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragging
              ? 'border-[#1A47B8] bg-[#EEF2FC]'
              : 'border-[#D8E0EF] bg-[#F5F7FB] hover:border-[#1A47B8] hover:bg-[#EEF2FC]'
          } ${busy ? 'pointer-events-none opacity-60' : ''}`}
        >
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#1A47B8] shadow-[0_1px_2px_rgba(15,27,61,0.08)]">
            <Upload className="h-5 w-5" />
          </span>
          {file ? (
            <>
              <span className="max-w-full truncate text-[14px] font-semibold">{file.name}</span>
              <span className="text-[12px] text-slate-500">
                {(file.size / 1024).toFixed(0)} KB · <span className="font-semibold text-[#1A47B8]">boshqasini tanlash</span>
              </span>
            </>
          ) : (
            <>
              <span className="text-[14px] font-semibold">
                Rasmni shu yerga tashlang yoki <span className="text-[#1A47B8]">tanlang</span>
              </span>
              <span className="text-[12px] text-slate-500">JPG, PNG yoki WEBP · 2 MB gacha</span>
            </>
          )}
          {fileInput}
        </label>

        {errorMsg && (
          <div role="alert" className="rounded-xl bg-[#FCEEF0] px-3.5 py-2.5 text-[13px] font-semibold text-[#9B1C2E] ring-1 ring-inset ring-[#B3263A]/20">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF1F7] pt-4">
          {user?.avatar_url && !file ? (
            <button
              type="button"
              onClick={handleRemove}
              disabled={!!busy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 text-[13px] font-semibold text-[#B3263A] hover:text-[#9B1C2E] disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {busy === 'remove' ? 'O‘chirilmoqda…' : 'Rasmni o‘chirish'}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={!!busy} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="button" onClick={handleSave} disabled={!file || !!busy} className={ui.primaryButton}>
              {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {busy === 'save' ? 'Saqlanmoqda…' : 'Saqlash'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
