import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  PlusCircle,
  BarChart3,
  Bell,
  Users,
  UserCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, TEAM_LABELS } from '../../constants/unicare';

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();

  const navItems = [
    {
      label: 'Dashboard',
      to: '/dashboard',
      icon: LayoutDashboard,
      roles: ['student', 'faculty', 'hod', 'admin', 'counsellor', 'principal'],
    },
    {
      label: user?.role === 'student' ? 'My Cases' : 'Case Queue',
      to: '/cases',
      icon: FolderKanban,
      roles: ['student', 'faculty', 'hod', 'admin', 'counsellor', 'principal'],
    },
    {
      label: 'Raise Support Case',
      to: '/cases/new',
      icon: PlusCircle,
      roles: ['student', 'faculty', 'hod', 'admin', 'counsellor'],
    },
    {
      label: 'Analytics & Reports',
      to: '/analytics',
      icon: BarChart3,
      roles: ['hod', 'admin', 'counsellor', 'principal'],
    },
    {
      label: 'Notifications',
      to: '/notifications',
      icon: Bell,
      roles: ['student', 'faculty', 'hod', 'admin', 'counsellor', 'principal'],
    },
    {
      label: 'Users & Teams',
      to: '/admin/users',
      icon: Users,
      roles: ['admin', 'principal'],
    },
    {
      label: 'My Profile',
      to: '/profile',
      icon: UserCircle,
      roles: ['student', 'faculty', 'hod', 'admin', 'counsellor', 'principal'],
    },
  ].filter((item) => item.roles.includes(user?.role));

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-navy-900 text-white flex flex-col transition-transform duration-300 ease-out lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block leading-none">
                UniCare
              </span>
              <span className="text-[11px] text-navy-200 font-medium tracking-wide">
                Student Support Hub
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-navy-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-navy-200/70">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/cases'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/40'
                      : 'text-navy-100 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Active Role & Team Badge */}
        <div className="p-4 m-3 rounded-2xl bg-navy-800/80 border border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-emerald-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user?.name}
              </p>
              <p className="text-xs text-emerald-300 font-medium truncate">
                {ROLE_LABELS[user?.role] || user?.role}
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-navy-200">
            <span className="truncate">{user?.department}</span>
            {user?.supportTeam && user.supportTeam !== 'none' && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-white font-medium ml-2 shrink-0">
                {TEAM_LABELS[user.supportTeam]?.split(' ')[0]}
              </span>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
