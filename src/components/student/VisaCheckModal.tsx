import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { ExternalLink, Globe, Plane, Search, ShieldCheck } from 'lucide-react';

interface VisaCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  passportNo?: string;
  dob?: string;
}

export const VisaCheckModal: React.FC<VisaCheckModalProps> = ({
  isOpen,
  onClose,
  studentName = 'Ali Valiyev',
  passportNo = 'FA1234567',
  dob = '2003-08-12',
}) => {
  const [queryPassport, setQueryPassport] = useState(passportNo);
  const [queryName, setQueryName] = useState(studentName);
  const [queryDob, setQueryDob] = useState(dob);

  const officialVisaUrl = 'https://www.visa.go.kr/openPage.do?MENU_ID=10301';

  const handleOpenOfficialPortal = () => {
    window.open(officialVisaUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🇰🇷 Korea Official Visa Status Checker (visa.go.kr)"
      maxWidth="lg"
    >
      <div className="space-y-4 py-1 text-slate-800">
        {/* Official Banner Header */}
        <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-4 rounded-xl shadow-md border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-dongeun-gold/20 flex items-center justify-center text-dongeun-gold font-extrabold text-lg border border-dongeun-gold/40">
              <Plane className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-dongeun-gold uppercase tracking-wider">
                Koreya Respublikasi Rasmiy Viza Portali
              </h4>
              <p className="text-xs font-bold text-white mt-0.5">www.visa.go.kr (KOREA VISA PORTAL)</p>
            </div>
          </div>
          <Button
            variant="success"
            size="sm"
            onClick={handleOpenOfficialPortal}
            icon={<ExternalLink className="w-3.5 h-3.5" />}
            className="shadow-sm"
          >
            Portalni Ochish
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-xs space-y-1.5 text-blue-900">
          <div className="font-bold flex items-center gap-1.5 text-dongeun-royal">
            <ShieldCheck className="w-4 h-4" />
            <span>Viza Statusini Tekshirish Yo‘riqnomasi:</span>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 font-medium">
            <li>Tugmani bosib rasmiy <strong>visa.go.kr</strong> portaliga o‘ting.</li>
            <li><strong>Check Application Status</strong> → <strong>Check Application Status & Print</strong> bo‘limini tanlang.</li>
            <li><strong>Type of Application</strong>: Diploma / Certificate of Visa Issuance deb belgilang.</li>
            <li>Passport Number va Tug‘ilgan sanangizni kiriting va <strong>Search</strong> tugmasini bosing.</li>
          </ol>
        </div>

        {/* Student Quick Copy Fields */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Sizning Revizitlaringiz (Portalda Ishlatish Uchun):
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Pasport Raqami"
              value={queryPassport}
              onChange={(e) => setQueryPassport(e.target.value)}
              className="bg-white font-mono font-bold"
            />
            <Input
              label="F.I.SH (Inglizcha)"
              value={queryName}
              onChange={(e) => setQueryName(e.target.value)}
              className="bg-white font-semibold"
            />
            <Input
              label="Tug‘ilgan Sana"
              type="date"
              value={queryDob}
              onChange={(e) => setQueryDob(e.target.value)}
              className="bg-white font-mono"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-[11px] text-slate-400 font-semibold italic">
            Rasmiy portal ma’lumotlari real-vaqt rejimida elchixona tomonidan yangilanadi.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Yopish
            </Button>
            <Button variant="primary" onClick={handleOpenOfficialPortal} icon={<Globe className="w-4 h-4" />}>
              visa.go.kr ga o‘tish
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
