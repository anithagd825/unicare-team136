import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationApi } from '../../api/notificationApi';
import { ROLE_LABELS } from '../../constants/unicare';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchUnread = () => {
      notificationApi
        .getNotifications({ unreadOnly: 'true' })
        .then((data) => {
          if (active) setUnreadCount(data.unreadCount || 0);
        })
        .catch(() => {});
    };
    fetchUnread();
    window.addEventListener('unicare:notifications-updated', fetchUnread);
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      window.removeEventListener('unicare:notifications-updated', fetchUnread);
      clearInterval(timer);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:block">
          <p className="text-xs font-medium text-slate-500">
            Joined-Up Student Support System
          </p>
          <p className="text-sm font-semibold text-navy-900">
            {ROLE_LABELS[user?.role]} Portal
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {user?.role !== 'principal' && (
          <Link
            to="/cases/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Raise Case</span>
          </Link>
        )}

        <Link
          to="/notifications"
          className="relative p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-navy-800 transition"
          title="Notifications"
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs sm:text-sm font-medium transition"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
