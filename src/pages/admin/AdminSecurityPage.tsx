import React from 'react';
import { Database, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { AdminMfaPolicy } from '../../components/admin/AdminMfaPolicy';
import { ui } from '../../components/layout/admin/adminUi';

/** /admin/settings — the 2FA policy and which Supabase project the app talks to. */
export const AdminSecurityPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      icon={<ShieldCheck className="h-4 w-4" />}
      eyebrow="Tizim"
      title="Xavfsizlik"
      description="Xodimlar hisoblarining ikki bosqichli himoyasi va ma’lumotlar bazasi ulanishi."
    />

    <AdminMfaPolicy />

    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF2FC] text-[#1A47B8]">
            <Database className="h-5 w-5" />
          </span>
          <div>
            <h3 className={ui.cardTitle}>Markaziy PostgreSQL baza</h3>
            <p className={ui.cardSubtitle}>Supabase — yagona ma’lumot manbai va Realtime sinxronizatsiya.</p>
          </div>
        </div>
      </div>
      <div className="px-5 py-4">
        <p className="text-[12px] font-semibold text-slate-500">Loyiha URL manzili</p>
        <p className="mt-1 break-all rounded-xl bg-[#F5F7FB] px-3.5 py-2.5 font-mono text-[13px] text-[#0F1B3D] ring-1 ring-inset ring-[#E3E8F2]">
          {import.meta.env.VITE_SUPABASE_URL || 'Sozlanmagan (VITE_SUPABASE_URL)'}
        </p>
      </div>
    </section>
  </div>
);
