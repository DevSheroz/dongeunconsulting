import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { AdminMfaPolicy } from '../../components/admin/AdminMfaPolicy';

/** /admin/settings — the 2FA policy. */
export const AdminSecurityPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      icon={<ShieldCheck className="h-4 w-4" />}
      eyebrow="Tizim"
      title="Xavfsizlik"
      description="Xodimlar hisoblarining ikki bosqichli himoyasi."
    />

    <AdminMfaPolicy />
  </div>
);
