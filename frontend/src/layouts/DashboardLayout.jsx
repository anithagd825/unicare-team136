import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FolderKanban,
  History,
  Bell,
  UserCircle,
  MessageSquareHeart,
  Users,
  Building2,
  Tags,
  Settings,
  BarChart3,
  ShieldAlert,
  FileCheck2,
  CalendarClock,
  Lock,
  GitMerge,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Bot,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/formatters';
import api from '../services/api';
import AiAssistantDrawer from '../components/AiAssistantDrawer';

const NAV_BY_ROLE = {
  STUDENT: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/cases/new', label: 'Create New Case', icon: PlusCircle },
    { to: '/student/cases', label: 'My Cases', icon: FolderKanban },
    { to: '/student/history', label: 'Case History', icon: History },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
    { to: '/student/feedback', label: 'Feedback', icon: MessageSquareHeart },
  ],
  FACULTY: [
    { to: '/staff/dashboard', label: 'Staff Dashboard', icon: LayoutDashboard },
    { to: '/staff/cases', label: 'Assigned Cases', icon: Briefcase },
    { to: '/staff/manage', label: 'Case Management', icon: FolderKanban },
    { to: '/staff/collaboration', label: 'Team Collaboration', icon: GitMerge },
    { to: '/staff/followups', label: 'Follow-ups', icon: CalendarClock },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  HOD: [
    { to: '/hod/dashboard', label: 'HOD Dashboard', icon: LayoutDashboard },
    { to: '/hod/cases', label: 'Department Cases', icon: FolderKanban },
    { to: '/hod/assignments', label: 'Staff Assignment', icon: Users },
    { to: '/hod/reports', label: 'Department Reports', icon: BarChart3 },
    { to: '/staff/collaboration', label: 'Cross-Dept Links', icon: GitMerge },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  ADMINISTRATION: [
    { to: '/administration/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/administration/requests', label: 'Administrative Requests', icon: FolderKanban },
    { to: '/administration/documents', label: 'Document Verification', icon: FileCheck2 },
    { to: '/staff/collaboration', label: 'Team Collaboration', icon: GitMerge },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  COUNSELLOR: [
    { to: '/counsellor/dashboard', label: 'Counsellor Dashboard', icon: LayoutDashboard },
    { to: '/counsellor/cases', label: 'Confidential Cases', icon: Lock },
    { to: '/counsellor/followups', label: 'Follow-up Schedule', icon: CalendarClock },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  PRINCIPAL: [
    { to: '/principal/dashboard', label: 'Principal Dashboard', icon: LayoutDashboard },
    { to: '/principal/analytics', label: 'Institution Analytics', icon: BarChart3 },
    { to: '/principal/departments', label: 'Dept Performance', icon: Building2 },
    { to: '/principal/escalations', label: 'Escalation Monitoring', icon: ShieldAlert },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: FolderKanban },
    { to: '/admin/settings', label: 'System Settings', icon: Settings },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  useEffect(() => {
    let active = true;
    const loadNotifs = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (active) setUnreadCount(data.unreadCount || 0);
      } catch {
        // Silent background poll
      }
    };
    loadNotifs();
    const timer = setInterval(loadNotifs, 25000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-navy-900 text-slate-200 shrink-0">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-navy-800">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <Link to="/" className="text-base font-bold text-white tracking-tight block leading-none">
              UniCare
            </Link>
            <span className="text-[11px] text-emerald-300 font-medium">
              {ROLE_LABELS[user?.role] || user?.role}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[11px] font-bold bg-red-500 text-white rounded-full">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-navy-800 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-navy-800/70">
            <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            {user?.department?.name && (
              <p className="text-[11px] text-emerald-300 truncate mt-0.5">{user.department.name}</p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-navy-800 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 max-w-full bg-navy-900 text-slate-200 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-navy-800">
              <span className="text-white font-bold">UniCare</span>
              <button onClick={() => setSidebarOpen(false)} className="text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-navy-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-navy-800">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-navy-800 rounded-lg"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-700 hidden sm:inline">
              UniCare Joined-Up Campus Support
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            >
              <Bot className="w-4 h-4" />
              AI Assistant
            </button>
            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-bold bg-red-600 text-white rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{user?.name}</p>
                <p className="text-[11px] text-slate-500 leading-tight">{ROLE_LABELS[user?.role]}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <AiAssistantDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
