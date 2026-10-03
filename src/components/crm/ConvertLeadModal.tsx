import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Lead } from '../../types';
import { LOGIN_URL } from '../../lib/site';
import { Check, CheckCircle2, Copy, DollarSign, Eye, EyeOff, GraduationCap, Lock, Send, Sparkles, User } from 'lucide-react';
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={<><GraduationCap className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> TALABAGA AYLANTIRISH - {firstName} {lastName}</>}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {/* Lead Info Banner */}
        <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-4 rounded-xl shadow-md border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-sky-400 font-bold uppercase tracking-wider">
              Klient Ma’lumotlari
            </div>
            <h4 className="text-sm font-black text-white mt-0.5">{firstName} {lastName}</h4>
            <p className="text-[11px] text-slate-300 mt-0.5">{lead?.phone} | {lead?.interested_program}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleAutoGenerate}
            icon={<Sparkles className="w-3.5 h-3.5 text-sky-400" />}
            className="border-slate-700 bg-slate-800 text-sky-300 text-[11px]"
          >
            Avto-generatsiya
          </Button>
        </div>

        {/* Tariff & Contract Amount Selection */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Shartnoma Summasi va Tarifini Tanlang:</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tayyor Tarif Paketi</label>
              <select
                value={tariffName}
                onChange={(e) => {
                  const picked = e.target.value;
                  setTariffName(picked);
                  // Match the whole "category - package" value. Splitting it on the
                  // separator never worked: category titles contain one themselves
                  // ("1. TIL KURSI - TOPIKSIZ"), so the price was never filled in.
                  const pkg = tariffs
                    .flatMap((c) => c.items.map((i) => ({ key: `${c.title} - ${i.name}`, item: i })))
                    .find((x) => x.key === picked)?.item;
                  // A negotiable package leaves the amount as typed.
                  if (pkg) {
                    const value = priceToNumber(pkg.price);
                    if (value > 0) setContractAmount(value);
                  }
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 font-bold text-slate-900 focus:border-dongeun-royal focus:outline-none"
              >
                <option value="">- Tarif paketini tanlang -</option>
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
              <Input
                label="Shartnoma Narxi ($ USD)"
                type="number"
                value={contractAmount}
                onChange={(e) => setContractAmount(Number(e.target.value))}
                placeholder="1200"
                icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
                required
                className="bg-white font-mono font-black text-emerald-600"
              />
            </div>
          </div>
        </div>

        {/* Custom Username & Password Fields */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Talabaning Xohishiga Ko‘ra Login va Parol Kiriting:
          </div>

          <Input
            label="Talaba Emaili (kirish uchun ishlatiladi)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jasur.karimov@gmail.com"
            icon={<User className="w-4 h-4 text-dongeun-royal" />}
            required
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Talaba Logini (Foydalanuvchi nomi)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Masalan: jasur_karimov, jasur2004..."
            icon={<User className="w-4 h-4 text-dongeun-royal" />}
            required
            className="bg-white font-bold text-slate-900"
          />

          <div className="relative">
            <Input
              label="Talaba Paroli"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masalan: jasur2026!"
              icon={<Lock className="w-4 h-4 text-dongeun-royal" />}
              required
              className="bg-white font-mono font-bold text-slate-900 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-8 text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Quick Action Share Buttons */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleCopyCredentials}
            icon={copied
              ? <Check className="w-3.5 h-3.5 text-emerald-600" />
              : <Copy className="w-3.5 h-3.5 text-slate-600" />}
            className="flex-1 text-xs justify-center"
          >
            {copied ? 'Nusxalandi!' : 'Login va Parolni Nusxalash'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleSendTelegram}
            icon={<Send className="w-3.5 h-3.5 text-blue-500" />}
            className="flex-1 text-xs justify-center border-blue-200 bg-blue-50/50 text-blue-800"
          >
            {telegramCopied ? 'Xabar nusxalandi - chatga joylang' : 'Telegram Orqali Yuborish'}
          </Button>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-semibold italic">
            Saqlanganda talaba ushbu login/parol bilan tizimga kira oladi.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button variant="success" type="submit" icon={<CheckCircle2 className="w-4 h-4" />}>
              Saqlash & Talabaga Aylantirish
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
