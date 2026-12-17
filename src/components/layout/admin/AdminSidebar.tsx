import React from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { NavLink as NavItem } from '../navLinks';
import { initials } from './adminUi';
import { useAvatarUrl } from '../../../hooks/useAvatarUrl';
import logoShield from '../../../assets/logo-shield.webp';

/**
 * Menu sections per role. Purely presentational: the links themselves still
 * come from getNavLinks(role), so a link added there shows up here without
 * touching this file - anything not listed lands in "Boshqa".
 */
type Section = { title: string; paths: string[] };
const SECTIONS: Record<string, Section[]> = {
  ADMIN: [
    { title: 'Asosiy', paths: ['/admin', '/profile'] },
    { title: 'Boshqaruv', paths: ['/admin/employees', '/consultant/students', '/groups', '/admin/reminders'] },
    { title: 'Sotuv & Moliya', paths: ['/call-center/crm', '/director/reports', '/admin/tariffs', '/sales-scripts'] },
    { title: 'Ma’lumotlar', paths: ['/admin/universities', '/kdb-bank'] },
    { title: 'Tizim', paths: ['/admin/activity', '/admin/settings'] },
  ],
  CONSULTANT: [
    // /consultant/students and /consultant/progress render the same page as
    // /consultant, so the consultant menu carries only the one entry.
    { title: 'Asosiy', paths: ['/consultant', '/groups', '/profile'] },
    { title: 'Sotuv', paths: ['/consultant/leads', '/consultant/reminders', '/consultant/tariffs', '/sales-scripts'] },
    { title: 'Ma’lumotlar', paths: ['/consultant/universities', '/kdb-bank'] },
  ],
  DIRECTOR: [
    { title: 'Asosiy', paths: ['/director', '/profile'] },
    { title: 'Boshqaruv', paths: ['/director/employees', '/consultant/students', '/groups', '/director/reminders'] },
    { title: 'Sotuv', paths: ['/call-center/crm', '/director/tariffs', '/sales-scripts'] },
    { title: 'Ma’lumotlar', paths: ['/director/universities', '/kdb-bank'] },
    { title: 'Tizim', paths: ['/admin/activity'] },
  ],
  ACCOUNTANT: [
    { title: 'Asosiy', paths: ['/admin', '/profile'] },
    { title: 'Boshqaruv', paths: ['/admin/employees', '/consultant/students', '/groups', '/admin/reminders'] },
    { title: 'Sotuv & Moliya', paths: ['/call-center/crm', '/director/reports', '/admin/tariffs', '/sales-scripts'] },
    { title: 'Ma’lumotlar', paths: ['/admin/universities', '/kdb-bank'] },
    { title: 'Tizim', paths: ['/admin/activity', '/admin/requests'] },
  ],
  STUDENT: [
    { title: 'Asosiy', paths: ['/student', '/profile'] },
    { title: 'Mening yo‘lim', paths: ['/student/progress', '/student/documents', '/student/payments'] },
    { title: 'Ma’lumotlar', paths: ['/student/universities', '/student/kdb-bank'] },
  ],
  CALL_CENTER: [
    { title: 'Asosiy', paths: ['/call-center', '/call-center/followups', '/profile'] },
    { title: 'Talabalar', paths: ['/call-center/students', '/groups'] },
    { title: 'Sotuv', paths: ['/call-center/tariffs', '/sales-scripts'] },
    { title: 'Ma’lumotlar', paths: ['/call-center/universities', '/kdb-bank'] },
  ],
};

SECTIONS.BOSH_RAHBAR = SECTIONS.DIRECTOR;
SECTIONS.RAHBAR = SECTIONS.DIRECTOR;

const ROLE_BADGE: Record<string, string> = {
  ADMIN: 'Admin',
  ACCOUNTANT: 'Buxgalter',
  CONSULTANT: 'Konsultant',
  CALL_CENTER: 'Call center',
  DIRECTOR: 'Rahbar',
  BOSH_RAHBAR: 'Bosh rahbar',
  RAHBAR: 'Rahbar',
  STUDENT: 'Talaba',
};

const groupLinks = (links: NavItem[], role: string) => {
  const used = new Set<string>();
  const groups = (SECTIONS[role] || SECTIONS.ADMIN).map(({ title, paths }) => {
    const items = paths
      .map((p) => links.find((l) => l.to === p))
      .filter((l): l is NavItem => Boolean(l));
    items.forEach((l) => used.add(l.to));
    return { title, items };
  });
  const rest = links.filter((l) => !used.has(l.to));
  if (rest.length) groups.push({ title: 'Boshqa', items: rest });
  return groups.filter((g) => g.items.length > 0);
};

/*
 * Collapsing must not move anything: only the sidebar's width animates and the
 * overflow clips the rest. So every element keeps the same box in both states -
 * icons sit at a fixed x (centred in the 80px rail), labels never unmount or
 * wrap (whitespace-nowrap) and only fade, section titles keep their height.
 * Swapping layouts on toggle is what made it jump.
 */
const fade = (hidden: boolean) =>
  `whitespace-nowrap transition-opacity duration-200 ${hidden ? 'opacity-0 pointer-events-none' : 'opacity-100'}`;

interface AdminSidebarProps {
  links: NavItem[];
  collapsed?: boolean;
  onNavigate?: () => void;
  user: { name: string; role: string; avatarPath?: string };
  onOpenProfile: () => void;
  onLogout: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  links,
  collapsed = false,
  onNavigate,
  user,
  onOpenProfile,
  onLogout,
}) => {
  const groups = groupLinks(links, user.role);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-gradient-to-b from-[#1D4FC4] via-brand to-[#143A9A] text-white dark:from-[#17306F] dark:via-[#142A62] dark:to-[#0F2150]">
      {/* Soft light from the top, the way the login panel reads */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-0 h-56 w-[22rem] rounded-full bg-white/[0.09] blur-3xl"
      />

      {/* Brand - the 51px-wide shield sits centred in the 80px rail */}
      <div className="relative flex h-[7.5rem] flex-shrink-0 items-center gap-3.5 pl-[14px]">
        <img src={logoShield} alt="" width={171} height={240} className="h-[4.5rem] w-auto flex-shrink-0" />
        <span className={`h-16 w-px flex-shrink-0 bg-white/30 ${fade(collapsed)}`} aria-hidden="true" />
        <div className={`min-w-0 ${fade(collapsed)}`}>
          <p className="leading-none text-[20px] font-extrabold tracking-[0.02em] text-white">DONG-EUN</p>
          <p className="mt-1.5 leading-none text-[15px] font-medium tracking-[0.08em] text-white/85">CONSULTING</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.12] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/90">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {ROLE_BADGE[user.role] || user.role}
          </p>
        </div>
      </div>

      {/* Menu */}
      <nav className="relative flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.25)_transparent]">
        {groups.map((group, gi) => (
          <div key={group.title} className={gi === 0 ? '' : 'mt-4'}>
            {/* Same height either way: the title fades out, a short rule fades in */}
            <div className="relative h-7">
              <p
                className={`absolute inset-x-0 top-0 px-[19px] text-[11px] font-semibold uppercase leading-7 tracking-[0.12em] text-white/50 ${fade(collapsed)}`}
              >
                {group.title}
              </p>
              <span
                aria-hidden="true"
                className={`absolute left-[16px] top-1/2 h-px w-6 bg-white/20 transition-opacity duration-200 ${
                  collapsed && gi > 0 ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
            <ul className="space-y-0.5">
              {group.items.map((link) => {
                const Icon = link.icon;
                return (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      end
                      onClick={onNavigate}
                      title={collapsed ? link.label : undefined}
                      aria-label={collapsed ? link.label : undefined}
                      className={({ isActive }) =>
                        `group relative flex h-10 items-center gap-3 rounded-xl px-[19px] text-[14px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                          isActive
                            ? 'bg-white/[0.16] font-semibold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]'
                            : 'font-medium text-white/75 hover:bg-white/[0.08] hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            aria-hidden="true"
                            className={`absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-white transition-opacity ${
                              isActive ? 'opacity-100' : 'opacity-0'
                            }`}
                          />
                          <Icon
                            className={`h-[18px] w-[18px] flex-shrink-0 ${
                              isActive ? 'text-white' : 'text-white/70 group-hover:text-white'
                            }`}
                          />
                          <span className={`truncate ${fade(collapsed)}`}>{link.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User card - the avatar stays centred in the rail; the text and logout
          fade (logout is always in the top bar too) */}
      <div className="relative flex-shrink-0 border-t border-white/10 px-3 pt-3 pb-4">
        <div
          className={`flex items-center gap-2 rounded-2xl p-2.5 ring-inset transition-colors duration-200 ${
            collapsed ? 'bg-transparent' : 'bg-white/[0.08] ring-1 ring-white/10'
          }`}
        >
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
            title="Mening profilim"
          >
            <UserAvatar name={user.name} avatarPath={user.avatarPath} />
            <span className={`min-w-0 ${fade(collapsed)}`}>
              <span className="block truncate text-[14px] font-bold">{user.name}</span>
              <span className="block text-[12px] font-medium text-white/65">{user.role}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Tizimdan Chiqish"
            tabIndex={collapsed ? -1 : 0}
            className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl text-white/75 hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer ${fade(collapsed)}`}
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
};

/** `avatarPath` is the avatars-bucket path from the profile row. */
const UserAvatar: React.FC<{ name: string; avatarPath?: string }> = ({ name, avatarPath }) => {
  const url = useAvatarUrl(avatarPath);
  return url ? (
    <img src={url} alt={name} className="h-9 w-9 flex-shrink-0 rounded-full object-cover ring-2 ring-white/60" />
  ) : (
    <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-white text-[12px] font-bold text-brand">
      {initials(name)}
    </span>
  );
};
