import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Inbox, LifeBuoy, Loader2, RotateCcw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { roleBadgeClass, ui } from '../../components/layout/admin/adminUi';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { describeUserAgent, helpAreaOption } from '../../lib/helpDesk';
import { timeAgo } from '../../utils/notifications';
import { formatDate } from '../../utils/formatters';
import { useFreshIds } from '../../hooks/useFreshIds';
import { useCanEdit } from '../../hooks/useCanEdit';

/** A support_requests row. ADMIN and ACCOUNTANT read these; only ADMIN closes them (RLS). */
interface SupportRequest {
  id: string;
  user_id: string | null;
  user_name: string | null;
  user_role: string | null;
  area: string;
  message: string;
  page: string | null;
  user_agent: string | null;
  status: 'Yangi' | 'Hal qilindi';
  telegram_sent_at: string | null;
  resolved_at: string | null;
  created_at: string;
  /** Path in the private "support" bucket, never a URL. */
  screenshot_path: string | null;
}

/**
 * The attached screenshot. The bucket is private, so the link is signed when
 * shown and lasts an hour - never stored (CLAUDE.md: signed URLs expire).
 */
const Screenshot: React.FC<{ path: string }> = ({ path }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.storage
      .from('support')
      .createSignedUrl(path, 3600)
      .then(({ data, error }: { data: { signedUrl: string } | null; error: unknown }) => {
        if (cancelled) return;
        if (error || !data?.signedUrl) setFailed(true);
        else setUrl(data.signedUrl);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  if (failed) return <p className="mt-2.5 text-[12px] text-slate-400">Skrinshotni ochib bo‘lmadi.</p>;
  if (!url) return <div className="mt-2.5 h-24 w-40 rounded-lg bg-mist" aria-hidden="true" />;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title="To‘liq o‘lchamda ochish"
      className="group mt-2.5 inline-block overflow-hidden rounded-lg border border-line-strong bg-canvas transition-[border-color,transform] duration-150 hover:border-brand active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
    >
      <img src={url} alt="Murojaatga biriktirilgan skrinshot" loading="lazy" className="de-swap h-24 w-auto max-w-[16rem] object-cover object-top" />
    </a>
  );
};

type Tab = 'Yangi' | 'Hal qilindi' | 'all';

const TABS: { id: Tab; label: string }[] = [
  { id: 'Yangi', label: 'Yangi' },
  { id: 'Hal qilindi', label: 'Hal qilindi' },
  { id: 'all', label: 'Hammasi' },
];

/** Plenty for years of reports; the list is read whole and filtered here. */
const LIMIT = 500;

const fullDate = (iso: string) => formatDate(iso);

/**
 * /admin/requests - the help desk reports sent from "Yordam" in the top bar.
 * Each one also went to the admins' Telegram; this is where they are closed.
 */
export const AdminRequestsPage: React.FC = () => {
  // ACCOUNTANT reads the reports but cannot close or reopen them.
  const canEdit = useCanEdit();
  const [rows, setRows] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('Yangi');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured() || !supabase) {
      setLoading(false);
      return;
    }
    const { data, error: err } = await supabase
      .from('support_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(LIMIT);
    setLoading(false);
    if (err) {
      console.error('[AdminRequestsPage] Murojaatlarni olishda xatolik:', err.message);
      setError('Murojaatlarni yuklab bo‘lmadi.');
      return;
    }
    setError('');
    setRows((data || []) as SupportRequest[]);
  }, []);

  // First load, then realtime for new reports and status changes made by
  // another admin. Focus re-reads, since realtime does not replay what it
  // missed while the tab slept.
  useEffect(() => {
    load();
    if (!isSupabaseConfigured() || !supabase) return;
    const client = supabase;
    const channel = client
      .channel('support-requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_requests' }, (payload: any) => {
        const row = payload.new as SupportRequest;
        if (payload.eventType === 'INSERT') {
          setRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
        } else if (payload.eventType === 'UPDATE') {
          setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...row } : r)));
        }
      })
      .subscribe();
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('focus', load);
      client.removeChannel(channel);
    };
  }, [load]);

  const setStatus = async (req: SupportRequest, status: SupportRequest['status']) => {
    if (!supabase || busyId) return;
    const resolved_at = status === 'Hal qilindi' ? new Date().toISOString() : null;
    setBusyId(req.id);
    setRows((prev) => prev.map((r) => (r.id === req.id ? { ...r, status, resolved_at } : r)));
    const { error: err } = await supabase.from('support_requests').update({ status, resolved_at }).eq('id', req.id);
    setBusyId(null);
    if (err) {
      setRows((prev) => prev.map((r) => (r.id === req.id ? req : r)));
      alert(`Holat saqlanmadi: ${err.message}`);
    }
  };

  const openCount = rows.filter((r) => r.status === 'Yangi').length;
  const visible = tab === 'all' ? rows : rows.filter((r) => r.status === tab);
  const fresh = useFreshIds(visible.map((r) => r.id));

  const emptyText =
    tab === 'Yangi'
      ? 'Ochiq murojaat yo‘q. Yangi murojaat kelganda shu yerda va Telegramda paydo bo‘ladi.'
      : tab === 'Hal qilindi'
        ? 'Hali hal qilingan murojaat yo‘q.'
        : 'Hali murojaat kelmagan. Xodimlar va talabalar yuqori paneldagi «Yordam» tugmasi orqali yozadi.';

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<LifeBuoy className="h-4 w-4" />}
        eyebrow="Tizim"
        title="Murojaatlar"
        description="Foydalanuvchilar «Yordam» tugmasi orqali yuborgan muammolar. Har biri Telegramga ham keladi; muammo hal bo‘lgach, shu yerda belgilang."
      />

      <section className={ui.card}>
        <div className={ui.cardHeader}>
          <div role="tablist" aria-label="Murojaatlar holati" className="flex flex-wrap gap-1 rounded-xl bg-mist p-1">
            {TABS.map(({ id, label }) => {
              const active = tab === id;
              const count = id === 'Yangi' ? openCount : id === 'Hal qilindi' ? rows.length - openCount : rows.length;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={`inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] font-semibold transition-[color,background-color,box-shadow] duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer ${
                    active ? 'bg-white text-ink shadow-[0_1px_2px_rgba(15,27,61,0.08)]' : 'text-slate-500 hover:text-ink'
                  }`}
                >
                  {label}
                  <span
                    className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold tabular-nums ${
                      id === 'Yangi' && count > 0 ? 'bg-danger text-white' : 'bg-line-soft text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <p className={ui.cardSubtitle}>Eng yangisi tepada</p>
        </div>

        {error ? (
          <p role="alert" className="px-5 py-14 text-center text-[14px] font-semibold text-danger-strong">
            {error}
          </p>
        ) : loading ? (
          <p className="flex items-center justify-center gap-2 px-5 py-14 text-[14px] text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Yuklanmoqda…
          </p>
        ) : visible.length === 0 ? (
          <div key={`empty-${tab}`} className="de-swap flex flex-col items-center gap-3 px-5 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mist text-slate-400">
              <Inbox className="h-6 w-6" />
            </span>
            <p className="max-w-sm text-[14px] text-slate-500">{emptyText}</p>
          </div>
        ) : (
          <ul key={tab} className="de-swap divide-y divide-line-soft">
            {visible.map((req) => {
              const { label, Icon } = helpAreaOption(req.area);
              const resolved = req.status === 'Hal qilindi';
              const device = describeUserAgent(req.user_agent);
              return (
                <li
                  key={req.id}
                  className={`flex flex-col gap-4 px-5 py-4 transition-colors duration-300 sm:flex-row sm:items-start ${
                    fresh.has(req.id) ? 'de-enter' : ''
                  } ${resolved ? 'bg-canvas/60' : ''}`}
                >
                  <span
                    className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl ${
                      resolved ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-tint text-brand'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[14px] font-bold text-ink">{label}</span>
                      <time dateTime={req.created_at} title={fullDate(req.created_at)} className="text-[12px] text-slate-400">
                        {timeAgo(req.created_at)}
                      </time>
                      {!req.telegram_sent_at && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                          <AlertTriangle className="h-3 w-3" /> Telegramga yetmadi
                        </span>
                      )}
                    </div>

                    <p className={`mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed ${resolved ? 'text-slate-500' : 'text-ink'}`}>
                      {req.message}
                    </p>

                    {req.screenshot_path && <Screenshot path={req.screenshot_path} />}

                    <dl className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <dt className="sr-only">Yuboruvchi</dt>
                        <dd className="font-semibold text-slate-700">{req.user_name || 'Noma’lum'}</dd>
                        {req.user_role && <span className={roleBadgeClass(req.user_role)}>{req.user_role}</span>}
                      </div>
                      {req.page && (
                        <div className="flex min-w-0 items-center gap-1">
                          <dt>Sahifa:</dt>
                          <dd className="truncate text-slate-600">{req.page}</dd>
                        </div>
                      )}
                      {device && (
                        <div className="flex items-center gap-1">
                          <dt className="sr-only">Qurilma</dt>
                          <dd title={req.user_agent || undefined}>{device}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="flex flex-shrink-0 flex-col items-start gap-1.5 sm:items-end">
                    {resolved ? (
                      <>
                        <span key="done" className="de-pop inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Hal qilindi
                        </span>
                        {req.resolved_at && (
                          <span className="text-[11px] text-slate-400" title={fullDate(req.resolved_at)}>
                            {timeAgo(req.resolved_at)}
                          </span>
                        )}
                        {canEdit && (
                        <button
                          type="button"
                          onClick={() => setStatus(req, 'Yangi')}
                          disabled={busyId === req.id}
                          className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-slate-500 hover:text-brand disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Qayta ochish
                        </button>
                        )}
                      </>
                    ) : canEdit && (
                      <button
                        type="button"
                        onClick={() => setStatus(req, 'Hal qilindi')}
                        disabled={busyId === req.id}
                        className={`${ui.secondaryButton} hover:border-emerald-600 hover:text-emerald-700`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Hal qilindi
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
