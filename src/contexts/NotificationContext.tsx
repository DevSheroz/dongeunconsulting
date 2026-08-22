import React, { createContext, useContext, useState, useEffect } from 'react';
import { NotificationItem, UserRole } from '../types';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  addNotification: (notification: Omit<NotificationItem, 'id' | 'created_at' | 'read'>) => void;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    target_role: 'CALL_CENTER',
    title: 'Yangi Lead Qabul Qilindi',
    message: 'Jasur Karimov CRM tizimiga Yangi Murojaat statusida qo‘shildi.',
    type: 'info',
    read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'n2',
    target_role: 'STUDENT',
    student_id: 's-201',
    title: '16-Bosqich Yangilandi',
    message: 'Konsultatsiya bosqichi: "2-bosqich: Universitet va yo‘nalish tanlash" ga o‘tkazildi.',
    type: 'success',
    read: false,
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'n3',
    target_role: 'CONSULTANT',
    title: 'Talaba Hujjat Yukladi',
    message: 'Ali Valiyev Pasport nusxasi faylini yukladi. Tasdiqlashingiz kutilmoqda.',
    type: 'info',
    read: false,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'n4',
    target_role: 'DIRECTOR',
    title: 'Yangi To‘lov Tushdi',
    message: 'Ali Valiyev tarafindan $600 USD to‘lov amalga oshirildi (Kassa/Bank).',
    type: 'success',
    read: false,
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
];

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role } = useAuth();

  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_notifications');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      return INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  });

  useEffect(() => {
    localStorage.setItem('dongeun_notifications', JSON.stringify(allNotifications));
  }, [allNotifications]);

  // Fetch initial notifications from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    const fetchNotifications = async () => {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[Supabase ERROR] Fetching notifications failed:', error);
        } else if (data && data.length > 0) {
          setAllNotifications(data as NotificationItem[]);
        }
      } catch (err) {
        console.error('[Supabase Exception] Notifications load exception:', err);
      }
    };

    fetchNotifications();

    // Subscribe to Realtime notifications
    const channel = supabase
      .channel('public-notifications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, (payload: RealtimePostgresChangesPayload<NotificationItem>) => {
        if (payload.eventType === 'INSERT') {
          const newNotif = payload.new as NotificationItem;
          setAllNotifications((prev) => [newNotif, ...(Array.isArray(prev) ? prev.filter((n) => n.id !== newNotif.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updated = payload.new as NotificationItem;
          setAllNotifications((prev) => (Array.isArray(prev) ? prev : []).map((n) => (n.id === updated.id ? updated : n)));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filter notifications for the currently logged-in role
  const safeList = Array.isArray(allNotifications) ? allNotifications : [];

  const userNotifications = safeList.filter((n) => {
    if (!n) return false;
    if (!n.target_role || n.target_role === 'ALL') return true;
    if (role === 'ADMIN') return true;
    return n.target_role === role;
  });

  const unreadCount = userNotifications.filter((n) => n && !n.read).length;

  const markAsRead = async (id: string) => {
    setAllNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((n) => (n.id === id ? { ...n, read: true } : n))
    );

    if (isSupabaseConfigured() && supabase && !id.startsWith('n_') && !id.startsWith('n1')) {
      try {
        const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id);
        if (error) console.error('[Supabase ERROR] Mark notification read failed:', error);
      } catch (e) {
        console.error('[Supabase Exception] Mark notification read exception:', e);
      }
    }
  };

  const addNotification = async (item: Omit<NotificationItem, 'id' | 'created_at' | 'read'>) => {
    let newNotif: NotificationItem = {
      ...item,
      id: 'n_' + Date.now(),
      read: false,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          title: item.title,
          message: item.message,
          type: item.type || 'info',
          target_role: item.target_role || 'ALL',
          read: false,
        };

        const { data, error } = await supabase.from('notifications').insert([dbPayload]).select();
        if (error) {
          console.error('[Supabase ERROR] Insert notification failed:', error);
        } else if (data && data.length > 0) {
          newNotif = data[0] as NotificationItem;
        }
      } catch (err) {
        console.error('[Supabase Exception] Insert notification exception:', err);
      }
    }

    setAllNotifications((prev) => [newNotif, ...(Array.isArray(prev) ? prev.filter((n) => n.id !== newNotif.id) : [])]);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications: userNotifications,
        unreadCount,
        markAsRead,
        addNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    return {
      notifications: [],
      unreadCount: 0,
      markAsRead: () => {},
      addNotification: () => {},
    };
  }
  return context;
};
