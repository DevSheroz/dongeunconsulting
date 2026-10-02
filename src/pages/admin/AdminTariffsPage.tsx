import React from 'react';
import { Award } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { TariffMatrix } from '../../components/finance/TariffMatrix';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';

/** /admin/tariffs — pending tariff change requests (if any), then the shared tariff matrix. */
export const AdminTariffsPage: React.FC = () => (
  <div className="space-y-6">
    <PageHeader
      icon={<Award className="h-4 w-4" />}
      eyebrow="Sotuv & Moliya"
      title="Tariflar"
      description="Tarif paketlari, ularning narxlari va konsultantlarning tarif o‘zgartirish so‘rovlari."
    />
    <PendingTariffRequestsWidget />
    <TariffMatrix />
  </div>
);
