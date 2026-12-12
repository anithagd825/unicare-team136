import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogIn, UserCheck } from 'lucide-react';
import { useAuth, getDashboardPathForRole } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@unicare.edu' },
  { label: 'Faculty / Staff', email: 'staff.acad@unicare.edu' },
  { label: 'HOD (Academic)', email: 'hod.acad@unicare.edu' },
  { label: 'Administration', email: 'admin@unicare.edu' },
  { label: 'Counsellor', email: 'counsellor@unicare.edu' },
  { label: 'Principal / Admin', email: 'principal@unicare.edu' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(getDashboardPathForRole(user.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@1234');
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center py-12 px-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900 font-bold text-xl">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            Sign In to UniCare
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Access your role-based student support or case coordination portal.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Institutional Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@unicare.edu"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-emerald-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-xs text-slate-600 mt-6 text-center">
            New student?{' '}
            <Link to="/register" className="text-emerald-700 font-semibold hover:underline">
              Create your student account
            </Link>
          </p>
        </div>

        {/* Demo Quick Fill */}
        <div className="bg-navy-900 text-white rounded-2xl p-8 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full">
              <UserCheck className="w-3.5 h-3.5" />
              Demo Accounts (Synthetic Data)
            </span>
            <h3 className="text-lg font-bold mt-3">Quick Role Switcher</h3>
            <p className="text-xs text-slate-300 mt-1">
              Click any role below to auto-fill credentials (password: <code className="text-emerald-300">Demo@1234</code>), then click Sign In.
            </p>

            <div className="grid grid-cols-1 gap-2 mt-5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="text-left px-3.5 py-2.5 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 flex items-center justify-between transition-colors"
                >
                  <span className="text-xs font-semibold text-white">{acc.label}</span>
                  <span className="text-[11px] font-mono text-emerald-300">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-6">
            All role permissions and counselling confidentiality boundaries are strictly enforced on the backend API.
          </p>
        </div>
      </div>
    </div>
  );
}
