import React from 'react';
import { ActivityLog } from '../../types';
import { formatDate } from '../../utils/formatters';
import { initials } from '../layout/admin/adminUi';

/** Rows of activity_logs, newest first as given. Used by the overview and the full log page. */
export const ActivityLogList: React.FC<{ logs: ActivityLog[] }> = ({ logs }) => (
  <ul className="divide-y divide-[#F1F4FA]">
    {logs.map((log) => (
      <li key={log.id} className="flex items-start gap-3 px-5 py-3.5">
        <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-[#F1F4FA] text-[11px] font-bold text-slate-600">
          {initials(log.user_name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] leading-snug text-slate-700">
            <span className="font-semibold text-[#0F1B3D]">{log.user_name}</span> <span>{log.action}</span>
          </p>
          {log.entity && (
            <span className="mt-1 inline-flex rounded-md bg-[#F1F4FA] px-2 py-0.5 text-[12px] font-medium text-slate-500">
              {log.entity}
            </span>
          )}
        </div>
        <span className="flex-shrink-0 whitespace-nowrap pt-0.5 text-[12px] tabular-nums text-slate-400">
          {formatDate(log.created_at)}
        </span>
      </li>
    ))}
  </ul>
);
