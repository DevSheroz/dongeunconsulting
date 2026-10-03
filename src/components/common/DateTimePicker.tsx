import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';

export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktabr', 'noyabr', 'dekabr'];
export const WEEKDAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const WEEK_HEADER = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const QUICK_TIMES = ['09:00', '10:00', '11:00', '14:00', '16:00', '18:00'];

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

interface DateTimePickerProps {
  /**
   * "YYYY-MM-DDTHH:mm", the same wall-clock format as a datetime-local input;
   * with `dateOnly`, a bare "YYYY-MM-DD" as from a date input.
   */
  value: string;
  onChange: (value: string) => void;
  /** Labels the calendar for screen readers. */
  label?: string;
  /** Pick a day only, with no time column. */
  dateOnly?: boolean;
}

/**
 * Date and time chosen on an inline calendar plus quick time slots. Inline, not
 * a popover: inside a Modal a popover is clipped by the dialog's overflow.
 */
export const DateTimePicker: React.FC<DateTimePickerProps> = ({ value, onChange, label = 'Sana', dateOnly = false }) => {
  const [datePart, timePart = '10:00'] = (value || '').split('T');
  const selected = datePart ? new Date(`${datePart}T00:00`) : null;
  const today = new Date();
  const todayStr = ymd(today);

  const [view, setView] = useState(() => {
    const base = selected && !Number.isNaN(selected.getTime()) ? selected : today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const setDate = (d: Date) => {
    onChange(dateOnly ? ymd(d) : `${ymd(d)}T${timePart.slice(0, 5)}`);
    setView(new Date(d.getFullYear(), d.getMonth(), 1));
  };
  const setTime = (t: string) => onChange(`${datePart || todayStr}T${t}`);

  // Monday-first grid: blanks before the 1st, then the month's days.
  const lead = (view.getDay() + 6) % 7;
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1)),
  ];

  // Forward-looking picks for scheduling; an expense is usually today or recent.
  const quickDays = dateOnly
    ? [
        { label: 'Bugun', date: today },
        { label: 'Kecha', date: addDays(today, -1) },
      ]
    : [
        { label: 'Bugun', date: today },
        { label: 'Ertaga', date: addDays(today, 1) },
        { label: '1 haftadan keyin', date: addDays(today, 7) },
      ];

  const summary =
    selected && !Number.isNaN(selected.getTime())
      ? `${selected.getDate()}-${MONTHS[selected.getMonth()]} ${selected.getFullYear()}, ${WEEKDAYS[selected.getDay()]}${
          dateOnly ? '' : `, soat ${timePart.slice(0, 5)}`
        }`
      : 'Sana tanlanmagan';

  const chip = (active: boolean) =>
    `inline-flex h-8 cursor-pointer items-center rounded-lg px-2.5 text-[13px] font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 ${
      active ? 'bg-[#1A47B8] text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-[#D8E0EF] hover:text-[#0F1B3D] hover:ring-[#1A47B8]'
    }`;

  return (
    <div className="rounded-2xl ring-1 ring-inset ring-[#E3E8F2]">
      <p className="border-b border-[#EDF1F7] px-4 py-3 text-[14px] font-bold text-[#0F1B3D]" aria-live="polite">
        {summary}
      </p>

      <div className={`grid gap-4 p-4 ${dateOnly ? '' : 'sm:grid-cols-[minmax(0,1fr)_11rem]'}`}>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
              className={`${ui.iconButton} h-8 w-8`}
              aria-label="Oldingi oy"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-[14px] font-semibold capitalize text-[#0F1B3D]">
              {MONTHS[view.getMonth()]} {view.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
              className={`${ui.iconButton} h-8 w-8`}
              aria-label="Keyingi oy"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div key={`${view.getFullYear()}-${view.getMonth()}`} role="group" aria-label={label} className="de-swap grid grid-cols-7 gap-1 text-center">
            {WEEK_HEADER.map((w) => (
              <span key={w} aria-hidden="true" className="pb-1 text-[11px] font-semibold text-slate-400">
                {w}
              </span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={`b${i}`} />;
              const key = ymd(d);
              const isSelected = key === datePart;
              const isToday = key === todayStr;
              const isPast = key < todayStr;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${d.getDate()}-${MONTHS[d.getMonth()]}, ${WEEKDAYS[d.getDay()]}`}
                  onClick={() => setDate(d)}
                  className={`grid h-9 cursor-pointer place-items-center rounded-lg text-[13px] font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/25 ${
                    isSelected
                      ? 'bg-[#1A47B8] text-white'
                      : isToday
                        ? 'text-[#1A47B8] ring-1 ring-inset ring-[#1A47B8] hover:bg-[#EEF2FC]'
                        : isPast
                          ? 'text-slate-300 hover:bg-[#F5F7FB] hover:text-slate-500'
                          : 'text-[#0F1B3D] hover:bg-[#EEF2FC]'
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {quickDays.map((q) => (
              <button key={q.label} type="button" onClick={() => setDate(q.date)} className={chip(ymd(q.date) === datePart)}>
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {!dateOnly && (
        <div className="border-t border-[#EDF1F7] pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <p className="mb-2 text-[13px] font-semibold text-[#0F1B3D]">Vaqt</p>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-2">
            {QUICK_TIMES.map((t) => (
              <button key={t} type="button" onClick={() => setTime(t)} className={`${chip(timePart.slice(0, 5) === t)} justify-center`}>
                {t}
              </button>
            ))}
          </div>
          <label className="mt-3 block">
            <span className="mb-1 block text-[12px] text-slate-500">Boshqa vaqt</span>
            <input
              type="time"
              required
              value={timePart.slice(0, 5)}
              onChange={(e) => e.target.value && setTime(e.target.value)}
              className={`${ui.input} tabular-nums`}
            />
          </label>
        </div>
        )}
      </div>
    </div>
  );
};
