import React, { useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, CheckCircle2, ImagePlus, LifeBuoy, Send, X } from 'lucide-react';
import { Modal } from '../../common/Modal';
import { useAuth } from '../../../contexts/AuthContext';
import { getNavLinks } from '../navLinks';
import {
  HELP_MESSAGE_MAX,
  HelpArea,
  helpAreaFromPath,
  helpAreaLabel,
  helpAreasFor,
  prepareScreenshot,
  submitHelpRequest,
} from '../../../lib/helpDesk';
import { roleBadgeClass, ui } from './adminUi';
import { OPEN_HELP_DESK_EVENT } from '../../../lib/announcements';

/**
 * "Yordam" in the top bar. Opens a short report to the admins: where the
 * problem is, what happened, and - shown to the user before sending - the
 * details that go with it automatically.
 */
export const HelpDeskButton: React.FC = () => {
  const [open, setOpen] = useState(false);

  // Opened from elsewhere too - the announcement card's "Sinab ko‘rish".
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_HELP_DESK_EVENT, show);
    return () => window.removeEventListener(OPEN_HELP_DESK_EVENT, show);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Yordam: adminga muammo haqida yozish"
        aria-label="Yordam: adminga muammo haqida yozish"
        aria-haspopup="dialog"
        className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-2.5 text-ink transition-[color,border-color,transform] duration-150 hover:border-brand hover:text-brand active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 cursor-pointer"
      >
        <LifeBuoy className="h-[18px] w-[18px]" />
        <span className="hidden text-[13px] font-semibold xl:inline">Yordam</span>
      </button>
      <HelpDeskDialog isOpen={open} onClose={() => setOpen(false)} />
    </>
  );
};

type Phase = 'form' | 'sending' | 'sent';

const HelpDeskDialog: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { user, role } = useAuth();
  const location = useLocation();
  const areas = helpAreasFor(role);
  const fieldId = useId();

  const [area, setArea] = useState<HelpArea | null>(null);
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [error, setError] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [shot, setShot] = useState<Blob | null>(null);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [shotError, setShotError] = useState<string | null>(null);
  const [shotBusy, setShotBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const areaGrid = useRef<HTMLDivElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);

  // Each opening starts fresh, with the area guessed from the current page.
  useEffect(() => {
    if (!isOpen) return;
    setArea(helpAreaFromPath(location.pathname, role));
    setMessage('');
    setPhase('form');
    setError(null);
    setTriedSubmit(false);
    setShot(null);
    setShotError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // The preview is a blob: URL for this dialog only - freed when replaced.
  useEffect(() => {
    if (!shot) {
      setShotUrl(null);
      return;
    }
    const url = URL.createObjectURL(shot);
    setShotUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [shot]);

  const takeFile = async (file?: File | null) => {
    if (!file) return;
    setShotError(null);
    setShotBusy(true);
    try {
      setShot(await prepareScreenshot(file));
    } catch (err: any) {
      setShotError(err?.message || 'Rasmni qo‘shib bo‘lmadi');
    } finally {
      setShotBusy(false);
    }
  };

  // Ctrl+V / Cmd+V anywhere in the open dialog attaches a copied screenshot;
  // pasting plain text into the description still works as usual.
  useEffect(() => {
    if (!isOpen || phase !== 'form') return;
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
      if (!item) return;
      e.preventDefault();
      takeFile(item.getAsFile());
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase]);

  const pageLabel =
    getNavLinks(role).find((l) => l.to === location.pathname)?.label || location.pathname;
  const trimmed = message.trim();
  const empty = trimmed.length === 0;
  const remaining = HELP_MESSAGE_MAX - message.length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTriedSubmit(true);
    // Take the user to the first missing field, top to bottom - a red line
    // alone is easy to miss below the fold on a phone.
    const missing = !area ? areaGrid.current?.querySelector<HTMLInputElement>('input[type="radio"]') : empty ? messageBox.current : null;
    if (missing) {
      missing.focus({ preventScroll: true });
      missing.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!area || phase === 'sending' || shotBusy) return;
    setPhase('sending');
    setError(null);
    try {
      await submitHelpRequest({
        area,
        message: trimmed,
        page: location.pathname,
        userAgent: navigator.userAgent,
        screenshot: shot,
      });
      setPhase('sent');
    } catch (err: any) {
      setPhase('form');
      setError(`Xabar yuborilmadi: ${err?.message || 'server bilan aloqa yo‘q'}. Qayta urinib ko‘ring.`);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="xl"
      // Closing mid-send would hide whether the report reached the admins.
      dismissible={phase !== 'sending'}
      title={
        <>
          <LifeBuoy className="h-5 w-5 text-brand" />
          Adminga muammo haqida yozish
        </>
      }
    >
      {phase === 'sent' ? (
        <div key="sent" className="de-swap py-6 text-center font-display text-ink">
          <span className="de-pop mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h4 className="mt-4 text-[18px] font-extrabold tracking-[-0.01em]">Xabaringiz adminga yuborildi</h4>
          <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-relaxed text-slate-500">
            “{area ? helpAreaLabel(area) : ''}” bo‘yicha xabaringizni admin ko‘rib chiqadi va siz bilan bog‘lanadi.
          </p>
          <button type="button" onClick={onClose} className={`${ui.primaryButton} mt-6`}>
            Yopish
          </button>
        </div>
      ) : (
        <form
          key="form"
          onSubmit={submit}
          className="de-swap space-y-6 font-display text-ink"
          noValidate
          // The whole dialog takes a dropped image, so a near miss attaches it
          // instead of the browser navigating away to open the file.
          onDragOver={(e) => {
            if (!Array.from(e.dataTransfer.types).includes('Files')) return;
            e.preventDefault();
            if (!shot) setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={(e) => {
            if (!e.dataTransfer.files?.length) return;
            e.preventDefault();
            setDragging(false);
            takeFile(e.dataTransfer.files[0]);
          }}
        >
          <fieldset>
            <legend className="text-[15px] font-bold">Muammo qayerda?</legend>
            <p className="mt-0.5 text-[13px] text-slate-500">Muammo chiqqan bo‘limni tanlang.</p>
            <div
              ref={areaGrid}
              className={`mt-3 grid grid-cols-2 gap-2 rounded-xl transition-shadow duration-200 ${areas.length > 6 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} ${
                triedSubmit && !area ? 'ring-2 ring-danger/40 ring-offset-4 ring-offset-white' : ''
              }`}
            >
              {areas.map(({ id, label, Icon }) => {
                const selected = area === id;
                return (
                  <label key={id} className="relative cursor-pointer">
                    <input
                      type="radio"
                      name={`${fieldId}-area`}
                      value={id}
                      checked={selected}
                      onChange={() => setArea(id)}
                      className="peer sr-only"
                    />
                    <span
                      className={`flex h-full min-h-[5.25rem] flex-col items-start justify-between gap-2 rounded-xl border px-3 py-2.5 transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 ${
                        selected
                          ? 'border-brand bg-brand-tint text-brand ring-1 ring-brand'
                          : 'border-line-strong bg-white text-ink hover:border-brand/60 hover:bg-canvas'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${selected ? 'text-brand' : 'text-slate-500'}`} />
                      <span className="text-[13px] font-semibold leading-tight">{label}</span>
                    </span>
                    {selected && (
                      <span className="de-pop absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            {triedSubmit && !area && (
              <p className="mt-2 text-[13px] font-semibold text-danger">Bo‘limni tanlang.</p>
            )}
          </fieldset>

          <div>
            <label htmlFor={`${fieldId}-message`} className="text-[15px] font-bold">
              Nima bo‘ldi?
            </label>
            <p className="mt-0.5 text-[13px] text-slate-500">Nima qilganingizni va nima kutganingizni qisqacha yozing.</p>
            <textarea
              ref={messageBox}
              id={`${fieldId}-message`}
              rows={4}
              maxLength={HELP_MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Masalan: talabaning 3-bosqichini “Tugallangan” qildim, sahifani yangilasam yana “Boshlanmagan” bo‘lib qoldi."
              aria-invalid={triedSubmit && empty}
              className="mt-3 block w-full resize-y rounded-xl border border-line-strong bg-white px-3.5 py-3 text-[14px] leading-relaxed text-ink placeholder:text-slate-400 transition-colors focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 aria-[invalid=true]:border-danger"
            />
            <div className="mt-1.5 flex items-start justify-between gap-3 text-[12px]">
              <span className="font-semibold text-danger">{triedSubmit && empty ? 'Muammoni qisqacha yozing.' : ''}</span>
              <span className={`tabular-nums ${remaining < 50 ? 'font-semibold text-amber-700' : 'text-slate-400'}`}>
                {message.length}/{HELP_MESSAGE_MAX}
              </span>
            </div>
          </div>

          <div>
            <p className="text-[15px] font-bold">
              Skrinshot <span className="text-[13px] font-medium text-slate-400">(ixtiyoriy)</span>
            </p>
            <p className="mt-0.5 text-[13px] text-slate-500">Ekrandagi muammoni rasmda ko‘rsatish tezroq yordam beradi.</p>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                takeFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {shotUrl ? (
              <div key="preview" className="de-swap relative mt-3 overflow-hidden rounded-xl border border-line-strong bg-canvas">
                <img src={shotUrl} alt="Biriktirilgan skrinshot" className="mx-auto max-h-56 w-auto object-contain" />
                <button
                  type="button"
                  onClick={() => setShot(null)}
                  aria-label="Skrinshotni olib tashlash"
                  title="Olib tashlash"
                  className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-ink/70 text-white backdrop-blur-sm transition-[background-color,transform] duration-150 hover:bg-ink active:scale-90 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                key="drop"
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={shotBusy}
                className={`de-swap mt-3 flex min-h-[10.5rem] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 disabled:opacity-60 cursor-pointer ${
                  dragging ? 'scale-[1.01] border-brand bg-brand-tint' : 'border-line-strong bg-canvas hover:border-brand/60 hover:bg-brand-tint/40'
                }`}
              >
                <span
                  className={`grid h-14 w-14 place-items-center rounded-2xl transition-colors duration-150 ${
                    dragging ? 'bg-brand text-white' : 'bg-brand-tint text-brand'
                  }`}
                >
                  <ImagePlus className="h-7 w-7" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-ink">
                    {shotBusy
                      ? 'Rasm tayyorlanmoqda…'
                      : dragging
                        ? 'Rasmni shu yerga qo‘yib yuboring'
                        : 'Rasm tanlang yoki shu yerga tashlang'}
                  </span>
                  <span className="mt-1 block text-[13px] text-slate-500">Yoki skrinshotni nusxalab Ctrl+V.</span>
                </span>
              </button>
            )}
            {shotError && <p className="mt-2 text-[13px] font-semibold text-danger">{shotError}</p>}
          </div>

          {/* Shown so the user knows exactly what the admin will see. */}
          <section aria-labelledby={`${fieldId}-context`} className="rounded-xl border border-line bg-canvas px-4 py-3">
            <h4 id={`${fieldId}-context`} className="text-[13px] font-bold text-slate-600">
              Xabarga avtomatik qo‘shiladi
            </h4>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
              <dt className="text-slate-500">Yuboruvchi</dt>
              <dd className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="truncate font-semibold">{user?.full_name || 'Foydalanuvchi'}</span>
                {user?.role && <span className={roleBadgeClass(user.role)}>{user.role}</span>}
              </dd>
              <dt className="text-slate-500">Sahifa</dt>
              <dd className="truncate font-semibold">{pageLabel}</dd>
              <dt className="text-slate-500">Vaqt</dt>
              <dd className="font-semibold tabular-nums">Yuborilgan payt</dd>
              <dt className="text-slate-500">Brauzer</dt>
              <dd className="text-slate-500">Brauzer va qurilma turi</dd>
              {shot && (
                <>
                  <dt className="text-slate-500">Skrinshot</dt>
                  <dd className="font-semibold">1 ta rasm</dd>
                </>
              )}
            </dl>
          </section>

          {error && (
            <p role="alert" className="de-swap rounded-xl bg-danger-tint px-4 py-3 text-[13px] font-semibold text-danger-strong">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-line-soft pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={phase === 'sending'}
              className={`${ui.secondaryButton} h-10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line-strong disabled:hover:text-ink`}
            >
              Bekor qilish
            </button>
            <button type="submit" disabled={phase === 'sending' || shotBusy} className={ui.primaryButton}>
              <Send className="h-4 w-4" />
              {phase === 'sending' ? 'Yuborilmoqda…' : 'Adminga yuborish'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
