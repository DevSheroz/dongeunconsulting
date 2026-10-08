import React, { createContext, useContext, useState, useEffect } from 'react';
import { NotificationItem, UserRole } from '../types';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (notification: Omit<NotificationItem, 'id' | 'created_at' | 'read'>) => void;
}


const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role, user } = useAuth();
  const userId = user?.id ?? null;

  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>([]);


  // Fetch notifications from Supabase - again on every sign-in or account
  // switch. It used to run once at page load, usually on /login while signed
  // out, so the list stayed empty until a manual reload.
  useEffect(() => {
    setAllNotifications([]);
    if (!isSupabaseConfigured() || !supabase || !userId) return;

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
  }, [userId]);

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

  /**
   * Clears the badge in one go.
   *
   * Scoped to the notifications this user can actually see - marking rows the
   * viewer was never shown would silently clear other people's badges, since
   * `notifications` is one shared table filtered by target_role at render
   * time. Locally-created rows (id prefixed 'n_') have no database row to
   * update and are skipped.
   */
  const markAllAsRead = async () => {
    const unread = userNotifications.filter((n) => n && !n.read);
    if (unread.length === 0) return;

    const unreadIds = new Set(unread.map((n) => n.id));
    setAllNotifications((prev) =>
      (Array.isArray(prev) ? prev : []).map((n) => (unreadIds.has(n.id) ? { ...n, read: true } : n))
    );

    const storedIds = unread
      .map((n) => n.id)
      .filter((id) => !id.startsWith('n_') && !id.startsWith('n1'));
    if (storedIds.length === 0) return;

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('notifications')
          .update({ read: true })
          .in('id', storedIds);
        if (error) console.error('[Supabase ERROR] Mark all notifications read failed:', error);
      } catch (e) {
        console.error('[Supabase Exception] Mark all notifications read exception:', e);
      }
    }
  };

  const addNotification = async (item: Omit<NotificationItem, 'id' | 'created_at' | 'read'>) => {
    // Minted here so the local copy and the realtime echo are the same row.
    const newNotif: NotificationItem = {
      ...item,
      id: crypto.randomUUID(),
      read: false,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          id: newNotif.id,
          title: item.title,
          message: item.message,
          type: item.type || 'info',
          target_role: item.target_role || 'ALL',
          // Callers pass student_id to address a notification at one student;
          // dropping it here made every such notification target the whole role.
          student_id: item.student_id || null,
          read: false,
        };

        // No .select(): staff addressing a student cannot read that row back
        // under notifications_select, and asking for it failed the insert (403).
        const { error } = await supabase.from('notifications').insert([dbPayload]);
        if (error) console.error('[Supabase ERROR] Insert notification failed:', error);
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
        markAllAsRead,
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
      markAllAsRead: () => {},
      addNotification: () => {},
    };
  }
  return context;
};
