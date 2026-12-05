import React, { useState, useEffect } from 'react';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { UserNotification } from '../../types';
import { apiRequest } from '../../services/api';
import { Link } from 'react-router-dom';

export const NotificationDrawer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifs = async () => {
    try {
      setLoading(true);
      const data = await apiRequest<{ ok: boolean; unread_count: number; notifications: UserNotification[] }>('/api/notifications/');
      if (data.ok) {
        setNotifications(data.notifications);
        setUnreadCount(data.unread_count);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 20000);
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read/', { method: 'POST' });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          if (!open) fetchNotifs();
        }}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-md animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-800 bg-dark-850 p-3 shadow-2xl z-50 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-2 py-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-emerald-400 transition-colors"
              >
                <Check className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No notifications yet. Account updates, bot trades and payouts appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  to={n.url || '/transactions'}
                  onClick={() => setOpen(false)}
                  className={`block rounded-xl p-2.5 transition-all border ${
                    n.is_read
                      ? 'border-slate-800/40 bg-slate-900/40 hover:bg-slate-800/40'
                      : 'border-emerald-500/20 bg-emerald-950/10 hover:bg-emerald-950/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-200">{n.title}</span>
                    {n.amount !== null && (
                      <span className={`text-xs font-mono font-bold ${n.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {n.amount >= 0 ? '+' : ''}${Math.abs(n.amount).toFixed(2)}
                      </span>
                    )}
                  </div>
                  {n.message && <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{n.message}</p>}
                  <div className="mt-1.5 text-[10px] text-slate-500 font-mono">{n.created_at}</div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
