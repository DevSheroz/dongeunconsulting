import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronLeft, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotifications } from '../../../contexts/NotificationContext';
import { useAvatarUrl } from '../../../hooks/useAvatarUrl';
import { getNavLinks } from '../navLinks';
import { useTheme } from '../../../lib/theme';
import { cleanNotificationTitle, notificationLook, timeAgo } from '../../../utils/notifications';
import { AdminShellContext, initials } from './adminUi';
import { AdminSidebar } from './AdminSidebar';
import { HelpDeskButton } from './HelpDesk';
import { AnnouncementCard } from './AnnouncementCard';
import { MaintenanceBanner, MaintenanceStrip, MaintenanceToggle, useMaintenanceNotice } from './MaintenanceNotice';
import logoEmblem from '../../../assets/logo-emblem.png';
import logoShield from '../../../assets/logo-shield.webp';

/**
 * The signed-in frame for every role (mounted through MainLayout): sidebar,
 * top bar, mobile drawer, styled after the login page. The menu comes from
 * getNavLinks(role); the avatar here and in the sidebar open /profile.
 */

/** `path` is the avatars-bucket path from the profile row. */
const Avatar: React.FC<{ path?: string; name: string; size?: string; ring?: string }> = ({
  path,
  name,
  size = 'h-9 w-9',
  ring = 'ring-2 ring-white',
}) => {
  const url = useAvatarUrl(path);
  return url ? (
    <img src={url} alt={name} className={`${size} rounded-full object-cover ${ring}`} />
  ) : (
    <span className={`${size} ${ring} grid place-items-center rounded-full bg-ink text-[12px] font-bold text-white`}>
      {initials(name)}
    </span>
  );
};

/** Light / dark switch. The icon shows what a press will switch to. */
const ThemeToggle: React.FC = () => {
  const { theme, toggle } = useTheme();
  const label = theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘i rejimga o‘tish';
  return (
    <button
      type="button"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
      title={label}
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-xl border border-line-strong bg-white text-ink transition-[color,border-color,transform] duration-150 hover:border-brand hover:text-brand active:scale-90 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 cursor-pointer"
    >
      <span key={theme} className="de-pop grid place-items-center">
        {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </span>
    </button>
  );
};

/** Bell + dropdown. Same data and actions as the Header's, closes on outside click. */
const Notifications: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const list = Array.isArray(notifications) ? notifications : [];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative grid h-10 w-10 place-items-center rounded-xl border border-line-strong bg-white text-ink transition-colors hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 cursor-pointer"
        title="Bildirishnomalar"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white ring-2 ring-canvas">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        // On phones the bell is not at the screen edge (profile and logout sit to
        // its right), so a panel anchored to it ran off the left side. There it
        // spans the screen below the top bar instead.
        <div className="de-drop fixed inset-x-4 top-[4.5rem] z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_12px_40px_rgba(15,27,61,0.16)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[22rem]">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
            <h4 className="text-[14px] font-bold text-ink">Bildirishnomalar</h4>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => markAllAsRead()}
                className="text-[12px] font-semibold text-brand hover:underline cursor-pointer"
                title="Barcha bildirishnomalarni o‘qilgan deb belgilash"
              >
                Barchasini o‘qildi ({unreadCount})
              </button>
            ) : (
              <span className="text-[12px] text-slate-400">{list.length} ta</span>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {list.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-slate-400">Bildirishnomalar yo‘q</p>
            ) : (
              list.map((n) => {
                const { Icon, tone } = notificationLook(n);
                return (
                  <button
                    type="button"
                    key={n.id}
                    onClick={() => markAsRead(n.id)}
                    title={n.read ? undefined : 'O‘qilgan deb belgilash'}
                    className={`flex w-full gap-3 border-b border-mist px-4 py-3 text-left transition-colors duration-200 last:border-0 hover:bg-canvas cursor-pointer ${
                      n.read ? '' : 'bg-brand-tint'
                    }`}
                  >
                    {/* The tile carries the subject; the dot on it, whether it is unread */}
                    <span className={`relative grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl transition-opacity duration-200 ${tone} ${n.read ? 'opacity-70' : ''}`}>
                      <Icon className="h-[18px] w-[18px]" />
                      {!n.read && (
                        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-white" aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-[13px] ${n.read ? 'font-medium text-slate-600' : 'font-bold text-ink'}`}>
                          {cleanNotificationTitle(n.title)}
                        </span>
                        <span className="flex-shrink-0 text-[11px] tabular-nums text-slate-400">{timeAgo(n.created_at)}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-relaxed text-slate-500">{n.message}</span>
                      {!n.read && <span className="sr-only">O‘qilmagan</span>}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/** Top-bar title on pages that are not in the menu. */
const FALLBACK_TITLE: Record<string, string> = {
  ADMIN: 'Admin paneli',
  ACCOUNTANT: 'Buxgalter paneli',
  CONSULTANT: 'Konsultant paneli',
  CALL_CENTER: 'Call center paneli',
  STUDENT: 'Talaba kabineti',
};

/** One curve for the sidebar width and the content offset, so they move as one. */
const SLIDE = 'duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none';

export const AdminShell: React.FC = () => {
  const { role, logout, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Students never see the fee reminder; it is the agency's bill, not theirs.
  const notice = useMaintenanceNotice();
  const showNotice = notice.visible && (role !== 'STUDENT' || notice.isOwner);

  const fullName = user?.full_name || 'Foydalanuvchi';
  const links = getNavLinks(role);
  const current = links.find((l) => l.to === location.pathname);
  const pageTitle = current?.label || FALLBACK_TITLE[role || ''] || 'Rahbar paneli';

  // A route change from inside the drawer should close it; so should Escape.
  useEffect(() => setDrawerOpen(false), [location.pathname]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  // Desktop only, and only for this visit: localStorage is reserved for the
  // session and login email (see CLAUDE.md), so the choice is not persisted.
  const [collapsed, setCollapsed] = useState(false);

  const sidebarProps = {
    links,
    user: { name: fullName, role: user?.role || 'ADMIN', avatarPath: user?.avatar_url },
    // The photo is changed on the profile page only, not from the shell.
    onOpenProfile: () => navigate('/profile'),
    onLogout: logout,
  };

  return (
    <div className="font-display min-h-[100dvh] bg-canvas text-ink">
      {/* Desktop sidebar */}
      {/* Width is the only thing that animates; the sidebar clips its own
          content, and the toggle sits outside that clip on the edge. */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden lg:block ${SLIDE} transition-[width] ${collapsed ? 'w-20' : 'w-72'}`}
      >
        <AdminSidebar {...sidebarProps} collapsed={collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Menyuni kengaytirish' : 'Menyuni yig‘ish'}
          aria-label={collapsed ? 'Menyuni kengaytirish' : 'Menyuni yig‘ish'}
          aria-expanded={!collapsed}
          className="absolute -right-3.5 top-[3.25rem] grid h-7 w-7 place-items-center rounded-full border border-line-strong bg-white text-brand shadow-[0_2px_8px_rgba(15,27,61,0.18)] transition-colors hover:bg-brand-tint focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/25 cursor-pointer"
        >
          <ChevronLeft className={`h-4 w-4 ${SLIDE} transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="animate-fade-in absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <aside className="de-slide-in absolute inset-y-0 left-0 w-[min(20rem,85vw)] shadow-2xl">
            <AdminSidebar {...sidebarProps} onNavigate={() => setDrawerOpen(false)} />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-xl text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
              title="Yopish"
            >
              <X className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}

      <div className={`flex min-h-[100dvh] min-w-0 flex-col ${SLIDE} transition-[padding-left] ${collapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
        {/* Top bar (desktop and mobile) */}
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
          {showNotice && <MaintenanceBanner dueLabel={notice.dueLabel} daysLeft={notice.daysLeft} missedMonth={notice.missedMonth} />}
          <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-line-strong bg-white text-ink lg:hidden cursor-pointer"
              title="Menyu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Below lg the sidebar (and its white shield) is hidden; the light
                bar carries the full-colour emblem instead. */}
            <img src={logoEmblem} alt="DONG-EUN" width={242} height={317} className="h-9 w-auto flex-shrink-0 lg:hidden dark:hidden" />
            {/* The full-colour emblem is navy and red, lost on the dark bar. */}
            <img src={logoShield} alt="DONG-EUN" width={171} height={240} className="hidden h-9 w-auto flex-shrink-0 dark:block lg:!hidden" />

            <div className="min-w-0 flex-1">
              <p className="hidden text-[12px] font-semibold uppercase tracking-[0.08em] text-brand sm:block">DONG-EUN CRM</p>
              <h1 className="truncate text-[17px] font-extrabold tracking-[-0.01em] text-ink sm:text-[18px]">{pageTitle}</h1>
            </div>

            {notice.isOwner && (
              <MaintenanceToggle
                visible={notice.visible}
                busy={notice.busy}
                needsMfa={!notice.canToggle}
                onToggle={notice.toggle}
              />
            )}
            <HelpDeskButton />
            <ThemeToggle />
            <Notifications />

            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-1 sm:pr-3 transition-colors hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 cursor-pointer"
              title="Mening profilim"
            >
              <Avatar path={user?.avatar_url} name={fullName} ring="ring-2 ring-line-strong" />
              <span className="hidden text-left md:block">
                <span className="block max-w-[12rem] truncate text-[13px] font-bold text-ink">{fullName}</span>
                <span className="block text-[11px] font-semibold text-slate-500">{user?.role || 'ADMIN'}</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={logout}
              className="hidden h-10 w-10 place-items-center rounded-xl text-slate-500 sm:grid transition-colors hover:bg-danger-tint hover:text-danger focus:outline-none focus-visible:ring-4 focus-visible:ring-danger/15 cursor-pointer"
              title="Tizimdan Chiqish"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <AdminShellContext.Provider value={true}>
            <Outlet />
          </AdminShellContext.Provider>
        </main>

        {showNotice && <MaintenanceStrip missedMonth={notice.missedMonth} />}
      </div>

      <AnnouncementCard raised={showNotice} />

    </div>
  );
};
