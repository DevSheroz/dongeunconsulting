import React, { useEffect, useRef, useState } from 'react';
import { Activity, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useCentralData } from '../../hooks/useCentralData';
import { PageHeader } from '../../components/common/PageHeader';
import { ActivityLogList } from '../../components/admin/ActivityLogList';
import { ui } from '../../components/layout/admin/adminUi';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { ActivityLog } from '../../types';

const LOGS_PER_PAGE = 100;

/** Page numbers to show: first, last, and a window around the current one, with gaps as null. */
const pageWindow = (current: number, total: number): (number | null)[] => {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
};

/**
 * /admin/activity — every activity_logs row, read-only, 100 per page.
 *
 * Each page is fetched from the server with .range(). The shared sync only
 * keeps the newest few rows, because the table is append-only and grows
 * forever; the page re-fetches when the sync sees the total change.
 */
export const AdminActivityPage: React.FC = () => {
  const { logsTotal } = useCentralData();

  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLElement>(null);

  const pageCount = Math.max(1, Math.ceil(total / LOGS_PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * LOGS_PER_PAGE;

  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) {
      setLoading(false);
      return;
    }
    const client = supabase;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error: err, count } = await client
        .from('activity_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(start, start + LOGS_PER_PAGE - 1);
      if (cancelled) return;
      setLoading(false);
      if (err) {
        console.error('[AdminActivityPage] Jurnalni olishda xatolik:', err.message);
        setError('Jurnalni yuklab bo‘lmadi.');
        return;
      }
      setError('');
      setRows((data || []) as ActivityLog[]);
      setTotal(count ?? 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [start, logsTotal]);

  const goTo = (p: number) => {
    setPage(Math.min(Math.max(1, p), pageCount));
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navButton = `${ui.secondaryButton} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#D8E0EF] disabled:hover:text-[#0F1B3D]`;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<Activity className="h-4 w-4" />}
        eyebrow="Tizim"
        title="Faoliyat jurnali"
        description="Tizimdagi har bir o‘zgarish: kim, nima va qachon. Yozuvlarni o‘zgartirib yoki o‘chirib bo‘lmaydi; 6 oydan eski yozuvlar avtomatik o‘chiriladi."
      />

      <section ref={listRef} className={`${ui.card} scroll-mt-24`}>
        <div className={ui.cardHeader}>
          <div>
            <h3 className={ui.cardTitle}>Barcha yozuvlar</h3>
            <p className={ui.cardSubtitle}>{total} ta yozuv · faqat ko‘rish uchun</p>
          </div>
          {pageCount > 1 && (
            <span className="text-[13px] font-medium tabular-nums text-slate-500">
              {current}-sahifa / {pageCount}
            </span>
          )}
        </div>

        {error ? (
          <p role="alert" className="px-5 py-14 text-center text-[14px] font-semibold text-[#9B1C2E]">
            {error}
          </p>
        ) : loading && rows.length === 0 ? (
          <p className="flex items-center justify-center gap-2 px-5 py-14 text-[14px] text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Yuklanmoqda…
          </p>
        ) : rows.length === 0 ? (
          <p className="px-5 py-14 text-center text-[14px] text-slate-500">Hozircha yozuvlar yo‘q.</p>
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <ActivityLogList logs={rows} />
          </div>
        )}

        {pageCount > 1 && (
          <nav
            aria-label="Jurnal sahifalari"
            className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-4 sm:flex-row"
          >
            <p className="text-[13px] tabular-nums text-slate-500">
              <span className="font-semibold text-[#0F1B3D]">
                {start + 1}–{start + rows.length}
              </span>{' '}
              / {total} ta yozuv
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                disabled={current === 1 || loading}
                className={navButton}
                aria-label="Oldingi sahifa"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Oldingi</span>
              </button>
              {pageWindow(current, pageCount).map((p, i) =>
                p === null ? (
                  <span key={`gap-${i}`} className="px-1 text-[13px] text-slate-400" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => goTo(p)}
                    aria-current={p === current ? 'page' : undefined}
                    className={`grid h-9 min-w-9 place-items-center rounded-xl px-2 text-[13px] font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 cursor-pointer ${
                      p === current
                        ? 'bg-[#1A47B8] text-white shadow-[0_1px_0_rgba(15,27,61,0.2)]'
                        : 'text-slate-600 hover:bg-[#F1F4FA] hover:text-[#0F1B3D]'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                disabled={current === pageCount || loading}
                className={navButton}
                aria-label="Keyingi sahifa"
              >
                <span className="hidden sm:inline">Keyingi</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </nav>
        )}
      </section>
    </div>
  );
};
