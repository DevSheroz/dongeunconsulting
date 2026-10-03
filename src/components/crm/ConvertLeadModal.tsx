import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Lead } from '../../types';
import { LOGIN_URL } from '../../lib/site';
import { Check, CheckCircle2, Copy, DollarSign, Eye, EyeOff, GraduationCap, Send, Sparkles } from 'lucide-react';
import { initials, ui } from '../layout/admin/adminUi';
import { generateTempPassword } from '../../utils/formatters';
import { fetchTariffs, TariffCategory } from '../../lib/tariffs';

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
  ) => void;
}

export const ConvertLeadModal: React.FC<ConvertLeadModalProps> = ({
  isOpen,
  onClose,
  lead,
  onConfirmConvert,
}) => {
  const firstName = lead?.first_name || 'talaba';
  const lastName = lead?.last_name || 'user';
  const defaultUser = `${firstName.toLowerCase()}_${lastName.toLowerCase()}`;

  const [username, setUsername] = useState(defaultUser);
  const [email, setEmail] = useState('');
  // Every student gets their own generated password, never a shared default.
  const [password, setPassword] = useState(() => generateTempPassword());
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [telegramCopied, setTelegramCopied] = useState(false);

  const programUpper = (lead?.interested_program || '').toUpperCase();
  const defaultAmount = programUpper.includes('BAKALAVR')
    ? 1200
    : programUpper.includes('TIL KURSI')
    ? 1200
    : programUpper.includes('ELECTRON')
    ? 3000
    : programUpper.includes('MAGISTRATURA')
    ? 1800
    : 1200;

  const [contractAmount, setContractAmount] = useState<number>(defaultAmount);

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

  /** "$10,500" -> 10500. Negotiable prices ("Kelishiladi") yield 0 so the
   *  operator types the agreed figure into the amount field. */
  const priceToNumber = (price: string) => Number(String(price).replace(/[^0-9.]/g, '')) || 0;

  useEffect(() => {
    if (lead) {
      const pUpper = (lead.interested_program || '').toUpperCase();
      const calculated = pUpper.includes('BAKALAVR')
        ? 1200
        : pUpper.includes('TIL KURSI')
        ? 1200
        : pUpper.includes('ELECTRON')
        ? 3000
        : pUpper.includes('MAGISTRATURA')
        ? 1800
        : 1200;
      setContractAmount(calculated);
      setUsername(`${(lead.first_name || 'talaba').toLowerCase()}_${(lead.last_name || 'user').toLowerCase()}`);
    }
  }, [lead]);

  const handleAutoGenerate = () => {
    // The 4-digit suffix only keeps the login unique; it is not a secret. The
    // password comes from generateTempPassword() - it used to be `DE${pin}!`,
    // i.e. one of 9,000 guessable values, sharing its digits with the login.
    const randomPin = Math.floor(1000 + Math.random() * 9000);
    setUsername(`${firstName.toLowerCase()}${randomPin}`);
    setPassword(generateTempPassword());
  };


  const handleCopyCredentials = () => {
    // The real name, not the 'talaba user' placeholder firstName/lastName fall back to.
    const studentName = `${lead?.first_name || ''} ${lead?.last_name || ''}`.trim();
    const text =
      `DONG-EUN CONSULTING - Talaba Kabineti\n` +
      (studentName ? `🎓 Talaba: ${studentName}\n` : '') +
      `🔗 Sayt: ${LOGIN_URL}\n👤 Login: ${username}\n🔑 Parol: ${password}\n💵 Shartnoma summasi: $${contractAmount} USD`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendTelegram = () => {
    const message = `🇰🇷 DONG-EUN CONSULTING - Talaba Shaxsiy Kabineti\n\nHurmatli ${firstName} ${lastName},\nSizning shaxsiy kabinet rekvizitlaringiz va shartnoma summasi tayyor bo‘ldi:\n\n🌐 Tizim havolasi: ${LOGIN_URL}\n👤 Login: ${username}\n🔑 Parol: ${password}\n💵 Shartnoma summasi: $${contractAmount} USD\n\nSavollar bo‘lsa konsultatsiya markazimizga murojaat qiling: +998 87 105-17-70`;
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      alert('Iltimos, Talaba Login va Parolini kiriting!');
      return;
    }
    onConfirmConvert(username.trim(), password.trim(), contractAmount, email.trim(), tariffName);
    onClose();
  };

  if (!lead) return null;

  const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';
  const section = 'space-y-4 rounded-2xl p-4 ring-1 ring-inset ring-[#E3E8F2] sm:p-5';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="truncate">Talabaga aylantirish</span>
        </span>
      }
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-5 text-[#0F1B3D]">
        {/* Who */}
        <div className="flex items-center gap-3 rounded-2xl bg-[#F5F7FB] px-4 py-3.5">
          <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#1A47B8] text-[13px] font-bold text-white">
            {initials(`${lead.first_name || ''} ${lead.last_name || ''}`)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold">
              {lead.first_name} {lead.last_name}
            </p>
            <p className="truncate text-[13px] text-slate-500">
              {[lead.phone, lead.interested_program].filter(Boolean).join(', ')}
            </p>
          </div>
        </div>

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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold">Kabinetga kirish</h3>
            <button type="button" onClick={handleAutoGenerate} className={ui.secondaryButton}>
              <Sparkles className="h-4 w-4" />
              Login va parol yaratish
            </button>
          </div>
          <div>
            <label htmlFor="conv-email" className={label}>Email (kirish uchun)</label>
            <input
              id="conv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jasur.karimov@gmail.com"
              className={ui.input}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="conv-user" className={label}>Login</label>
              <input
                id="conv-user"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="jasur_karimov"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${ui.input} pr-11 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`${ui.iconButton} absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2`}
                  aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={handleCopyCredentials} className={`${ui.secondaryButton} h-10 flex-1`}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Nusxalandi' : 'Login va parolni nusxalash'}
            </button>
            <button type="button" onClick={handleSendTelegram} className={`${ui.secondaryButton} h-10 flex-1`}>
              <Send className="h-4 w-4 text-[#1A47B8]" />
              {telegramCopied ? 'Xabar nusxalandi, chatga joylang' : 'Telegram orqali yuborish'}
            </button>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-[#EDF1F7] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-slate-500">Saqlangach, talaba shu login va parol bilan kira oladi.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button
              type="submit"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-[14px] font-bold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
            >
              <CheckCircle2 className="h-4 w-4" />
              Talabaga aylantirish
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
