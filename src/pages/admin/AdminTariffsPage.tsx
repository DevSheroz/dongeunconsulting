import React from 'react';
import { TariffMatrix } from '../../components/finance/TariffMatrix';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';

/** /admin/tariffs - the shared tariff page, with pending tariff change requests (if any) above the prices. */
export const AdminTariffsPage: React.FC = () => <TariffMatrix aside={<PendingTariffRequestsWidget />} />;
