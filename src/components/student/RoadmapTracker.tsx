import React from 'react';
import { RoadmapStage, StageStatus } from '../../types';
import { formatDate } from '../../utils/formatters';
import { AlertTriangle, Check } from 'lucide-react';

interface RoadmapTrackerProps {
  roadmap?: RoadmapStage[];
  onUpdateStage?: (stageNumber: number, status: StageStatus, percentage: number) => void;
  canEdit?: boolean;
}

const STATUS_STYLE: Record<StageStatus, { dot: string; badge: string; line: string }> = {
  Tugallangan: { dot: 'bg-emerald-600 text-white', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', line: 'bg-emerald-500' },
  Jarayonda: { dot: 'bg-[#1A47B8] text-white ring-4 ring-[#1A47B8]/15', badge: 'bg-[#EEF2FC] text-[#1A47B8] ring-[#1A47B8]/20', line: 'bg-[#E3E8F2]' },
  'Muammo mavjud': { dot: 'bg-[#B3263A] text-white', badge: 'bg-[#FCEEF0] text-[#9B1C2E] ring-[#B3263A]/20', line: 'bg-[#E3E8F2]' },
  Boshlanmagan: { dot: 'bg-white text-slate-500 ring-1 ring-inset ring-[#D8E0EF]', badge: 'bg-slate-100 text-slate-600 ring-slate-500/20', line: 'bg-[#E3E8F2]' },
};

const STATUSES: StageStatus[] = ['Boshlanmagan', 'Jarayonda', 'Tugallangan', 'Muammo mavjud'];

/** The 16-stage path from first consultation to studying in Korea, as a timeline. */
export const RoadmapTracker: React.FC<RoadmapTrackerProps> = ({
  roadmap = [],
  onUpdateStage,
  canEdit = false,
}) => {
  const safeRoadmap = Array.isArray(roadmap) ? roadmap : [];
  const total = safeRoadmap.length || 16;
  const completedCount = safeRoadmap.filter((r) => r && r.status === 'Tugallangan').length;
  const overallProgress = Math.round((completedCount / total) * 100);
  const current = safeRoadmap.find((r) => r.status === 'Jarayonda') || safeRoadmap.find((r) => r.status !== 'Tugallangan');

  return (
    <div className="font-display space-y-5 text-[#0F1B3D]">
      {/* Progress */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[15px] font-bold">
            <span className="text-[22px] font-extrabold tabular-nums text-[#1A47B8]">{overallProgress}%</span> tayyor
          </p>
          <p className="text-[13px] text-slate-500 tabular-nums">
            {completedCount} / {total} bosqich tugallandi
            {current && completedCount < total ? `, hozir: ${current.stage_name}` : ''}
          </p>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EDF1F7]">
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: `${overallProgress}%` }} />
        </div>
      </div>

      {/* Timeline */}
      <ol className="relative">
        {safeRoadmap.map((stage, i) => {
          const style = STATUS_STYLE[stage.status] || STATUS_STYLE.Boshlanmagan;
          const last = i === safeRoadmap.length - 1;
          return (
            <li key={stage.stage_number} className="relative flex gap-4 pb-4 last:pb-0">
              {!last && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[15px] top-8 bottom-0 w-0.5 rounded-full transition-colors duration-300 ${style.line}`}
                />
              )}
              <span
                className={`relative z-[1] grid h-8 w-8 flex-shrink-0 place-items-center rounded-full text-[12px] font-bold tabular-nums transition-colors duration-300 ${style.dot}`}
              >
                {stage.status === 'Tugallangan' ? (
                  <Check className="h-4 w-4" />
                ) : stage.status === 'Muammo mavjud' ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  stage.stage_number
                )}
              </span>

              <div
                className={`flex min-w-0 flex-1 flex-col gap-2 rounded-xl px-3.5 py-2.5 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between ${
                  stage.status === 'Jarayonda' ? 'bg-[#F5F7FB] ring-1 ring-inset ring-[#1A47B8]/15' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className={`text-[14px] leading-snug ${stage.status === 'Boshlanmagan' ? 'font-medium text-slate-600' : 'font-semibold'}`}>
                    {stage.stage_name}
                  </p>
                  <p className="text-[12px] text-slate-400">Yangilangan: {formatDate(stage.updated_at)}</p>
                </div>

                {canEdit && onUpdateStage ? (
                  <label className="flex-shrink-0">
                    <span className="sr-only">{stage.stage_name} holati</span>
                    <select
                      value={stage.status}
                      onChange={(e) =>
                        onUpdateStage(
                          stage.stage_number,
                          e.target.value as StageStatus,
                          e.target.value === 'Tugallangan' ? 100 : e.target.value === 'Jarayonda' ? 50 : 0
                        )
                      }
                      className={`h-8 cursor-pointer rounded-lg border-0 px-2.5 pr-7 text-[12px] font-semibold ring-1 ring-inset transition-colors focus:outline-none focus:ring-2 focus:ring-[#1A47B8]/40 ${style.badge}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className={`flex-shrink-0 self-start rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset sm:self-auto ${style.badge}`}>
                    {stage.status}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
