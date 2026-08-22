import React from 'react';
import { RoadmapStage, StageStatus } from '../../types';
import { getStageStatusColor, formatDate } from '../../utils/formatters';
import { CheckCircle2, Clock, AlertTriangle, Layers } from 'lucide-react';

interface RoadmapTrackerProps {
  roadmap?: RoadmapStage[];
  onUpdateStage?: (stageNumber: number, status: StageStatus, percentage: number) => void;
  canEdit?: boolean;
}

export const RoadmapTracker: React.FC<RoadmapTrackerProps> = ({
  roadmap = [],
  onUpdateStage,
  canEdit = false,
}) => {
  const safeRoadmap = Array.isArray(roadmap) ? roadmap : [];
  const completedCount = safeRoadmap.filter((r) => r && r.status === 'Tugallangan').length;
  const overallProgress = Math.round((completedCount / 16) * 100);

  return (
    <div className="space-y-6">
      {/* Overall Progress Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-5 rounded-2xl shadow-xl border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
              <Layers className="w-4 h-4 text-sky-400" />
              <span>16-Bosqichli Koreya Konsultatsiya Yo‘l Xaritasi</span>
            </div>
            <h3 className="text-lg font-black mt-1 text-white">Talabaning Umumiy Tayyorgarlik Jarayoni</h3>
            <p className="text-xs text-slate-300 mt-1">
              Boshlang‘ich konsultatsiyadan Koreyaga yetib borib o‘qishni boshlashgacha
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-xs border border-white/20">
            <div className="text-right">
              <div className="text-2xl font-black text-white">{overallProgress}%</div>
              <div className="text-[10px] text-slate-300 font-semibold uppercase">Bajarilgan</div>
            </div>
            <div className="w-12 h-12 rounded-full border-4 border-sky-400 flex items-center justify-center font-bold text-xs">
              {completedCount}/16
            </div>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden mt-4 border border-slate-700">
          <div
            className="bg-gradient-to-r from-emerald-500 to-sky-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* 16 Stages Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {safeRoadmap.map((stage) => (
          <div
            key={stage.stage_number}
            className={`p-4 rounded-xl border transition-all duration-200 ${
              stage.status === 'Tugallangan'
                ? 'bg-emerald-50/40 border-emerald-200'
                : stage.status === 'Jarayonda'
                ? 'bg-blue-50/40 border-blue-300 shadow-sm ring-1 ring-blue-200'
                : stage.status === 'Muammo mavjud'
                ? 'bg-red-50/40 border-red-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    stage.status === 'Tugallangan'
                      ? 'bg-emerald-600 text-white'
                      : stage.status === 'Jarayonda'
                      ? 'bg-dongeun-royal text-white animate-pulse'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {stage.stage_number}
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{stage.stage_name}</h4>
                  <p className="text-[10px] text-slate-500">So‘nggi yangilanish: {formatDate(stage.updated_at)}</p>
                </div>
              </div>

              {/* Status Badge */}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStageStatusColor(
                  stage.status
                )}`}
              >
                {stage.status}
              </span>
            </div>

            {/* Stage Progress Slider or Edit Controls */}
            {canEdit && onUpdateStage && (
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <select
                  value={stage.status}
                  onChange={(e) =>
                    onUpdateStage(
                      stage.stage_number,
                      e.target.value as StageStatus,
                      e.target.value === 'Tugallangan' ? 100 : e.target.value === 'Jarayonda' ? 50 : 0
                    )
                  }
                  className="text-xs bg-slate-50 border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800"
                >
                  <option value="Boshlanmagan">Boshlanmagan</option>
                  <option value="Jarayonda">Jarayonda</option>
                  <option value="Tugallangan">Tugallangan</option>
                  <option value="Muammo mavjud">Muammo mavjud</option>
                </select>

                <div className="flex items-center gap-1 text-xs font-mono font-bold text-slate-700">
                  <span>{stage.percentage}%</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
