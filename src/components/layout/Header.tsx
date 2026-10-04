import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { LogOut, Bell, Shield, Check, Camera } from 'lucide-react';
import { Button } from '../common/Button';
import { ProfileAvatarModal } from '../profile/ProfileAvatarModal';
import { useAvatarUrl } from '../../hooks/useAvatarUrl';
import { cleanNotificationTitle } from '../../utils/notifications';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const avatarSrc = useAvatarUrl(user?.avatar_url);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const fullName = user?.full_name || 'Foydalanuvchi';
  const roleName = user?.role || 'STUDENT';
  const avatarLetter = fullName ? fullName.charAt(0) : 'U';

  return (
    <header className="hidden lg:flex sticky top-0 z-30 h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:px-6">
      {/* Left side spacer */}
      <div className="flex items-center gap-3"></div>

      {/* Right side controls */}
      <div className="flex items-center gap-3">
        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white p-3 shadow-2xl border border-slate-200 z-50 animate-scale-up">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Bildirishnomalar</h4>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => markAllAsRead()}
                    className="text-[11px] font-bold text-dongeun-royal hover:text-blue-800 hover:underline transition-colors"
                    title="Barcha bildirishnomalarni o‘qilgan deb belgilash"
                  >
                    Barchasini o‘qildi ({unreadCount})
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">{safeNotifications.length} ta</span>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {safeNotifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">Bildirishnomalar yo‘q</p>
                ) : (
                  safeNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => markAsRead(n.id)}
                      className={`p-2.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        n.read ? 'bg-slate-50 text-slate-600' : 'bg-blue-50 text-blue-900 font-medium border-l-2 border-dongeun-royal'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold">{cleanNotificationTitle(n.title)}</span>
                        {!n.read && <Check className="w-3 h-3 text-dongeun-royal" />}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info & Avatar Upload Badge */}
        <div
          onClick={() => setIsAvatarModalOpen(true)}
          className="flex items-center gap-2 border-l border-slate-200 pl-3 cursor-pointer group hover:opacity-90 transition-opacity"
          title="Profil rasmini yuklash va o‘zgartirish"
        >
          <div className="relative">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={fullName}
                className="h-9 w-9 rounded-full object-cover border-2 border-sky-400 shadow-xs group-hover:border-dongeun-royal transition-colors"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-dongeun-navy text-white font-bold text-xs shadow-sm border border-slate-700 group-hover:border-dongeun-royal transition-colors">
                {avatarLetter}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-dongeun-royal text-white p-0.5 rounded-full border border-white opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-2.5 h-2.5" />
            </div>
          </div>

          <div className="hidden md:block text-left">
            <div className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-dongeun-royal transition-colors">
              {fullName}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-dongeun-royal font-semibold uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              <span>{roleName}</span>
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={logout}
          icon={<LogOut className="w-4 h-4 text-red-600" />}
          className="hover:border-red-300 hover:bg-red-50 text-red-600 text-xs font-semibold"
        >
          <span className="hidden sm:inline">Chiqish</span>
        </Button>
      </div>

      {/* Profile Avatar Upload Modal */}
      <ProfileAvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
    </header>
  );
};
