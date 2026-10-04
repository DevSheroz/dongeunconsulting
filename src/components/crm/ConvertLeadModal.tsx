import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Lead } from '../../types';
import { LOGIN_URL } from '../../lib/site';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { initials, ui } from '../layout/admin/adminUi';
import { generateTempPassword } from '../../utils/formatters';
import { fetchTariffs, TariffCategory } from '../../lib/tariffs';
import { ConvertLeadResult } from '../../contexts/CentralDataContext';

interface ConvertLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead?: Lead | null;
  onConfirmConvert: (
    customUsername: string,
    customPassword: string,
    customContractAmount: number | undefined,
    email: string,
    tariffName: string
  ) => Promise<ConvertLeadResult | undefined>;
}

const defaultAmountFor = (program?: string) => {
  const p = (program || '').toUpperCase();
  if (p.includes('ELECTRON')) return 3000;
  if (p.includes('MAGISTRATURA')) return 1800;
  return 1200;
};

/**
 * Lead -> student, in two steps. The form creates the student, contract and
 * login account; only then does the result step offer to copy or send the
 * credentials, so nobody is handed a login that was never created.
 */
export const ConvertLeadModal: React.FC<ConvertLeadModalProps> = ({
  isOpen,
  onClose,
  lead,
  onConfirmConvert,
}) => {
  const firstName = lead?.first_name || 'talaba';
  const lastName = lead?.last_name || 'user';

  const [username, setUsername] = useState(`${firstName.toLowerCase()}_${lastName.toLowerCase()}`);
  const [email, setEmail] = useState('');
  // Every student gets their own generated password, never a shared default.
  const [password, setPassword] = useState(() => generateTempPassword());
  const [showPassword, setShowPassword] = useState(false);
  const [contractAmount, setContractAmount] = useState<number>(defaultAmountFor(lead?.interested_program));

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ConvertLeadResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [telegramCopied, setTelegramCopied] = useState(false);

  /**
   * The package list used to be three hardcoded options that did not exist in
   * the price list, and the contract's tariff_name was then guessed back from
   * the amount - so every $1,200 contract was labelled "Bakalavr / Til Kursi"
   * even when it was the Magistratura or Kasbiy Ta'lim package at the same
   * price. Both now come from tariff_packages.
   */
  const [tariffs, setTariffs] = useState<TariffCategory[]>([]);
  const [tariffName, setTariffName] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchTariffs().then((rows) => {
      if (!cancelled) setTariffs(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (lead) {
      setContractAmount(defaultAmountFor(lead.interested_program));
      setUsername(`${(lead.first_name || 'talaba').toLowerCase()}_${(lead.last_name || 'user').toLowerCase()}`);
    }
  }, [lead]);

  /** "$10,500" -> 10500. Negotiable prices ("Kelishiladi") yield 0 so the
   *  operator types the agreed figure into the amount field. */
  const priceToNumber = (price: string) => Number(String(price).replace(/[^0-9.]/g, '')) || 0;

  const studentName = `${lead?.first_name || ''} ${lead?.last_name || ''}`.trim();

  const flash = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
  };
  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    flash(key);
  };

  // Students sign in with their email - the credentials say so. They used to
  // give the username as "Login", which the sign-in form does not accept.
  const credentialsText =
    `DONG-EUN CONSULTING - Talaba kabineti\n` +
    (studentName ? `Talaba: ${studentName}\n` : '') +
    `Sayt: ${LOGIN_URL}\nEmail: ${email.trim()}\nParol: ${password}\nShartnoma summasi: $${contractAmount} USD`;

  const handleSendTelegram = () => {
    const message =
      `DONG-EUN CONSULTING - Talaba shaxsiy kabineti\n\n` +
      `Hurmatli ${studentName || 'talaba'},\nshaxsiy kabinetingiz tayyor:\n\n` +
      `Sayt: ${LOGIN_URL}\nEmail: ${email.trim()}\nParol: ${password}\nShartnoma summasi: $${contractAmount} USD\n\n` +
      `Savollar bo‘lsa, markazimizga murojaat qiling: +998 87 105-17-70`;
    const tgUser = (lead?.telegram || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '');

    if (tgUser) {
      // t.me/<username> cannot carry text, so opening it alone left the chat
      // empty. Put the message on the clipboard first; the operator pastes it.
      navigator.clipboard?.writeText(message).catch(() => {});
      setTelegramCopied(true);
      setTimeout(() => setTelegramCopied(false), 4000);
      window.open(`https://t.me/${encodeURIComponent(tgUser)}`, '_blank', 'noopener,noreferrer');
      return;
    }

    // No username: the share dialog does pre-fill text, and the operator picks
    // the chat. Telegram requires `url` here, so it stays alongside the text.
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(LOGIN_URL)}&text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.trim().length < 8) return;
    setBusy(true);
    try {
      const outcome = await onConfirmConvert(username.trim(), password.trim(), contractAmount, email.trim(), tariffName);
      setResult(outcome || { student: null, accountCreated: false, accountError: 'Talabani yaratib bo‘lmadi.' });
    } finally {
      setBusy(false);
    }
  };

  if (!lead) return null;

  const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';
  const section = 'space-y-4 rounded-2xl p-4 ring-1 ring-inset ring-[#E3E8F2] sm:p-5';
  const fieldIconButton = `${ui.iconButton} h-8 w-8`;
  const primaryButton =
    'inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-5 text-[14px] font-bold text-white shadow-[0_1px_2px_rgba(5,150,105,0.3)] transition-[background-color,transform] duration-150 hover:bg-emerald-700 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30 disabled:cursor-wait disabled:opacity-80 disabled:active:scale-100';
  const passwordTooShort = password.trim().length > 0 && password.trim().length < 8;

  const title = (
    <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
      <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
        <GraduationCap className="h-4 w-4" />
      </span>
      <span className="truncate">Talabaga aylantirish</span>
    </span>
  );

  return (
    // Closing mid-request would hide the outcome, so the window holds until
    // the server answers.
    <Modal isOpen={isOpen} onClose={busy ? () => {} : onClose} title={title} maxWidth="2xl">
      {result ? (
        <ResultStep
          result={result}
          studentName={studentName}
          email={email.trim()}
          password={password}
          copied={copied}
          telegramCopied={telegramCopied}
          onCopy={copy}
          onCopyAll={() => copy('all', credentialsText)}
          onTelegram={handleSendTelegram}
          onBack={() => setResult(null)}
          onDone={onClose}
          primaryButton={primaryButton}
        />
      ) : (
        <form onSubmit={handleSubmit} className="de-swap font-display space-y-5 text-[#0F1B3D]">
          {/* Who */}
          <div className="flex items-center gap-3 rounded-2xl bg-[#F5F7FB] px-4 py-3.5">
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#1A47B8] text-[13px] font-bold text-white">
              {initials(studentName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold">{studentName}</p>
              <p className="truncate text-[13px] text-slate-500">
                {[lead.phone, lead.interested_program].filter(Boolean).join(', ')}
              </p>
            </div>
          </div>

          <fieldset disabled={busy} className="space-y-5">
            {/* Contract */}
            <section className={section}>
              <h3 className="text-[15px] font-bold">Shartnoma</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <div>
                  <label htmlFor="conv-tariff" className={label}>
                    Tarif paketi <span className="font-normal text-slate-400">(ixtiyoriy)</span>
                  </label>
                  <select
                    id="conv-tariff"
                    value={tariffName}
                    onChange={(e) => {
                      const picked = e.target.value;
                      setTariffName(picked);
                      const pkg = tariffs
                        .flatMap((c) => c.items.map((i) => ({ key: `${c.title} - ${i.name}`, item: i })))
                        .find((x) => x.key === picked)?.item;
                      // A negotiable package leaves the amount as typed.
                      if (pkg) {
                        const value = priceToNumber(pkg.price);
                        if (value > 0) setContractAmount(value);
                      }
                    }}
                    className={`${ui.input} cursor-pointer`}
                  >
                    <option value="">Paket tanlanmagan</option>
                    {tariffs.map((cat) => (
                      <optgroup key={cat.title} label={cat.title}>
                        {cat.items.map((item) => (
                          <option key={`${cat.title} - ${item.name}`} value={`${cat.title} - ${item.name}`}>
                            {item.name} ({item.price})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="conv-amount" className={label}>Summa (USD)</label>
                  <div className="relative">
                    <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                    <input
                      id="conv-amount"
                      type="number"
                      inputMode="decimal"
                      required
                      min={0}
                      value={contractAmount}
                      onChange={(e) => setContractAmount(Number(e.target.value))}
                      placeholder="1200"
                      className={`${ui.input} pl-9 font-semibold tabular-nums`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Login */}
            <section className={section}>
              <div>
                <h3 className="text-[15px] font-bold">Kabinetga kirish</h3>
                <p className="mt-0.5 text-[13px] text-slate-500">Talaba shu email va parol bilan tizimga kiradi.</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="conv-email" className={label}>Email</label>
                  <input
                    id="conv-email"
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jasur.karimov@gmail.com"
                    className={ui.input}
                  />
                </div>
                <div>
                  <label htmlFor="conv-pass" className={label}>Parol</label>
                  <div className="relative">
                    <input
                      id="conv-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-describedby={passwordTooShort ? 'conv-pass-hint' : undefined}
                      className={`${ui.input} pr-[6.25rem] font-mono`}
                    />
                    <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPassword(generateTempPassword());
                          setShowPassword(true);
                          flash('regen');
                        }}
                        className={fieldIconButton}
                        title="Yangi parol yaratish"
                        aria-label="Yangi parol yaratish"
                      >
                        <RefreshCw key={copied === 'regen' ? 'r1' : 'r0'} className="de-pop h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={fieldIconButton}
                        title={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                        aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => copy('pass', password)}
                        className={fieldIconButton}
                        title="Parolni nusxalash"
                        aria-label="Parolni nusxalash"
                      >
                        <span key={copied === 'pass' ? 'done' : 'idle'} className="de-pop grid place-items-center">
                          {copied === 'pass' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                        </span>
                      </button>
                    </div>
                  </div>
                  {passwordTooShort && (
                    <p id="conv-pass-hint" className="mt-1.5 text-[12px] font-medium text-[#B3263A]">
                      Kamida 8 belgi bo‘lsin.
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label htmlFor="conv-user" className={label}>
                  Foydalanuvchi nomi <span className="font-normal text-slate-400">(tizim ichida ko‘rinadi)</span>
                </label>
                <input
                  id="conv-user"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="jasur_karimov"
                  className={`${ui.input} font-mono`}
                />
              </div>
            </section>
          </fieldset>

          <div className="flex flex-col-reverse gap-3 border-t border-[#EDF1F7] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-slate-500">Kirish ma’lumotlarini yuborish talaba yaratilgach chiqadi.</p>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} disabled={busy} className={`${ui.secondaryButton} h-11 flex-1 sm:flex-none`}>
                Bekor qilish
              </button>
              <button type="submit" disabled={busy} className={`${primaryButton} flex-1 sm:flex-none`}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GraduationCap className="h-4 w-4" />}
                {busy ? 'Yaratilmoqda…' : 'Talabani yaratish'}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
};

interface ResultStepProps {
  result: ConvertLeadResult;
  studentName: string;
  email: string;
  password: string;
  copied: string | null;
  telegramCopied: boolean;
  onCopy: (key: string, text: string) => void;
  onCopyAll: () => void;
  onTelegram: () => void;
  onBack: () => void;
  onDone: () => void;
  primaryButton: string;
}

/** What the conversion produced, and - only if a login exists - ways to hand it over. */
const ResultStep: React.FC<ResultStepProps> = ({
  result,
  studentName,
  email,
  password,
  copied,
  telegramCopied,
  onCopy,
  onCopyAll,
  onTelegram,
  onBack,
  onDone,
  primaryButton,
}) => {
  const { student, accountCreated, accountError, existing } = result;

  // Nothing was saved: say why, and let the operator go back and retry.
  if (!student) {
    return (
      <div className="de-swap font-display space-y-5 text-[#0F1B3D]">
        <Notice tone="red" title="Talaba yaratilmadi">
          {accountError || 'Noma’lum xatolik.'} Lid o‘z bosqichida qoldi, qayta urinib ko‘rishingiz mumkin.
        </Notice>
        <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
          <button type="button" onClick={onDone} className={`${ui.secondaryButton} h-11`}>
            Yopish
          </button>
          <button type="button" onClick={onBack} className={primaryButton}>
            <ArrowLeft className="h-4 w-4" />
            Formaga qaytish
          </button>
        </div>
      </div>
    );
  }

  const rows: [string, string, string][] = [
    ['site', 'Sayt', LOGIN_URL],
    ['email', 'Email', email],
    ['pw', 'Parol', password],
  ];

  return (
    <div className="de-swap font-display space-y-5 text-[#0F1B3D]">
      <div className="flex items-center gap-3.5">
        <span className="de-pop grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-[17px] font-extrabold">{existing ? 'Talaba allaqachon mavjud' : 'Talaba yaratildi'}</p>
          <p className="truncate text-[13px] text-slate-500">
            {[studentName, student.student_code].filter(Boolean).join(', ')}
          </p>
        </div>
      </div>

      {existing ? (
        <Notice tone="blue" title="Yangi hisob yaratilmadi">
          Bu klient avvaldan talabalar ro‘yxatida bor. Lid unga bog‘landi; uning email va paroli o‘zgarmadi.
        </Notice>
      ) : accountCreated ? (
        <section className="overflow-hidden rounded-2xl ring-1 ring-inset ring-[#E3E8F2]">
          <div className="flex items-center justify-between gap-3 border-b border-[#EDF1F7] bg-[#F8FAFD] px-4 py-3">
            <h3 className="text-[14px] font-bold">Kirish ma’lumotlari</h3>
            <span className="text-[12px] text-slate-500">Parol boshqa joyda saqlanmaydi</span>
          </div>
          <dl className="divide-y divide-[#F1F4FA]">
            {rows.map(([key, name, value]) => (
              <div key={key} className="flex items-center gap-3 px-4 py-2.5">
                <dt className="w-14 flex-shrink-0 text-[13px] text-slate-500">{name}</dt>
                <dd className={`min-w-0 flex-1 truncate text-[14px] font-semibold ${key === 'pw' ? 'font-mono' : ''}`}>{value}</dd>
                <button
                  type="button"
                  onClick={() => onCopy(key, value)}
                  className={`${ui.iconButton} h-8 w-8 flex-shrink-0`}
                  title={`${name}ni nusxalash`}
                  aria-label={`${name}ni nusxalash`}
                >
                  <span key={copied === key ? 'done' : 'idle'} className="de-pop grid place-items-center">
                    {copied === key ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </span>
                </button>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <Notice tone="amber" title="Kirish hisobi yaratilmadi">
          {accountError || 'Sababi noma’lum.'} Talaba va shartnoma saqlandi; hisobni administrator yaratishi kerak.
        </Notice>
      )}

      <div className="flex flex-col gap-2 border-t border-[#EDF1F7] pt-4 sm:flex-row sm:items-center sm:justify-end">
        {accountCreated && !existing && (
          <>
            <button type="button" onClick={onCopyAll} className={`${ui.secondaryButton} h-11`}>
              <span key={copied === 'all' ? 'done' : 'idle'} className="de-pop grid place-items-center">
                {copied === 'all' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              </span>
              {copied === 'all' ? 'Nusxalandi' : 'Hammasini nusxalash'}
            </button>
            <button
              type="button"
              onClick={onTelegram}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#229ED9] px-4 text-[14px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-[#1C8DC2] active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#229ED9]/30"
            >
              <Send className="h-4 w-4" />
              {telegramCopied ? 'Nusxalandi, chatga joylang' : 'Telegram orqali yuborish'}
            </button>
          </>
        )}
        <button type="button" onClick={onDone} className={primaryButton}>
          <Check className="h-4 w-4" />
          Tayyor
        </button>
      </div>
    </div>
  );
};

const NOTICE_TONE = {
  red: { box: 'bg-[#FCEEF0] ring-[#B3263A]/20', icon: 'text-[#B3263A]', Icon: AlertTriangle },
  amber: { box: 'bg-amber-50 ring-amber-600/20', icon: 'text-amber-700', Icon: AlertTriangle },
  blue: { box: 'bg-[#EEF2FC] ring-[#1A47B8]/20', icon: 'text-[#1A47B8]', Icon: Info },
};

const Notice: React.FC<{ tone: keyof typeof NOTICE_TONE; title: string; children: React.ReactNode }> = ({ tone, title, children }) => {
  const t = NOTICE_TONE[tone];
  return (
    <div className={`flex gap-3 rounded-2xl p-4 ring-1 ring-inset ${t.box}`} role={tone === 'blue' ? 'status' : 'alert'}>
      <t.Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${t.icon}`} />
      <div>
        <p className="text-[14px] font-bold text-[#0F1B3D]">{title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">{children}</p>
      </div>
    </div>
  );
};
