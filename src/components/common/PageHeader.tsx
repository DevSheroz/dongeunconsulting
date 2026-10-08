import React from 'react';
import { twMerge } from 'tailwind-merge';
import { useInAdminShell } from '../layout/admin/adminUi';

/**
 * The banner at the top of the shared pages (Guruhlar, Profil, CRM, …).
 *
 * Below AdminShell it takes the shell's look: the sidebar's brand-blue
 * gradient and Manrope. It stays a dark banner on purpose, so the actions the
 * pages put on the right (coloured buttons, translucent stat tiles, light
 * badges), all built for a dark background, keep their contrast unchanged.
 *
 * Everywhere else it renders exactly the navy banner the pages had before;
 * `className` / `titleClassName` carry their per-page tweaks to that one.
 */

interface PageHeaderProps {
  icon?: React.ReactNode;
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Right-hand side: buttons, badges, stat tiles. */
  actions?: React.ReactNode;
  /** Full-width content under the heading row, inside the banner. */
  footer?: React.ReactNode;
  /** The title starts with an icon: lay it out as a row. */
  iconTitle?: boolean;
  tone?: 'sky' | 'amber';
  className?: string;
  titleClassName?: string;
  /** Use the shell's look for every role, not only below AdminShell. */
  shellLook?: boolean;
  /**
   * Pin `actions` to the title row instead of centring them against the whole
   * heading. Suits a single button beside a long description, which otherwise
   * floats mid-height on desktop and drops under the text on phones.
   */
  actionsBesideTitle?: boolean;
}

const ROW = 'flex flex-col md:flex-row md:items-center justify-between gap-4';

export const PageHeader: React.FC<PageHeaderProps> = ({
  icon,
  eyebrow,
  title,
  description,
  actions,
  footer,
  iconTitle,
  tone = 'sky',
  className,
  titleClassName,
  shellLook,
  actionsBesideTitle,
}) => {
  const inAdmin = useInAdminShell();

  if (inAdmin || shellLook) {
    const shellHeading = (
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-white/75">
          {icon}
          <span>{eyebrow}</span>
        </p>
        <h2
          className={`mt-1.5 text-[1.375rem] font-extrabold leading-tight tracking-[-0.02em] text-white sm:text-[1.5rem] ${
            iconTitle ? 'flex items-center gap-2' : ''
          }`}
        >
          {title}
        </h2>
      </div>
    );
    const shellDescription = description && (
      <p className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-white/80">{description}</p>
    );

    return (
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1D4FC4] via-brand to-[#143A9A] p-5 dark:from-[#1E4199] dark:via-[#1A3A8A] dark:to-[#132C6E] font-display text-white shadow-[0_8px_24px_rgba(26,71,184,0.18)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-[28rem] rounded-full bg-white/[0.08] blur-3xl"
        />
        <div className={`relative ${footer ? 'space-y-4' : ''}`}>
          {actionsBesideTitle ? (
            <div>
              <div className="flex items-start justify-between gap-4">
                {shellHeading}
                {actions && <div className="flex-shrink-0">{actions}</div>}
              </div>
              {shellDescription}
            </div>
          ) : (
            <div className={ROW}>
              <div className="min-w-0">
                {shellHeading}
                {shellDescription}
              </div>
              {actions}
            </div>
          )}
          {footer}
        </div>
      </div>
    );
  }

  const heading = (
    <>
      <div>
        <div
          className={`flex items-center gap-2 font-bold text-xs uppercase tracking-widest ${
            tone === 'amber' ? 'text-amber-400' : 'text-sky-400'
          }`}
        >
          {icon}
          <span>{eyebrow}</span>
        </div>
        <h2 className={twMerge('text-xl font-black mt-1 text-white', iconTitle && 'flex items-center gap-2', titleClassName)}>{title}</h2>
        {description && <p className="text-xs text-slate-300 mt-0.5">{description}</p>}
      </div>
      {actions}
    </>
  );

  return (
    <div
      className={twMerge(
        'bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800',
        footer ? 'space-y-4' : ROW,
        className
      )}
    >
      {footer ? (
        <>
          <div className={ROW}>{heading}</div>
          {footer}
        </>
      ) : (
        heading
      )}
    </div>
  );
};
