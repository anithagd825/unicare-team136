import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'student@unicare.edu' },
  { label: 'Faculty', email: 'faculty@unicare.edu' },
  { label: 'HOD', email: 'hod@unicare.edu' },
  { label: 'Admin', email: 'admin@unicare.edu' },
  { label: 'Counsellor', email: 'counsellor@unicare.edu' },
  { label: 'Principal', email: 'principal@unicare.edu' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Unicare@123');
    setError('');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Institutional Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-navy-500/30 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">UniCare</h1>
            <p className="text-xs text-navy-200">
              Joined-Up Student Support & Case Management
            </p>
          </div>
        </div>

        <div className="relative space-y-6 max-w-lg">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            One Unified Campus Support Network
          </span>
          <h2 className="text-4xl font-extrabold leading-tight">
            Connecting students with every college support team in one place.
          </h2>
          <p className="text-navy-100 text-base leading-relaxed">
            Seamless collaboration between Faculty, HODs, Student Counsellors,
            Administration, and Leadership—with strict confidentiality where
            it matters most.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-2xl font-bold text-emerald-400">6 Roles</p>
              <p className="text-xs text-navy-200 mt-1">Role-based access</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-2xl font-bold text-emerald-400">Auto-ID</p>
              <p className="text-xs text-navy-200 mt-1">Smart case routing</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-2xl font-bold text-emerald-400">Private</p>
              <p className="text-xs text-navy-200 mt-1">Counselling shield</p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-navy-200">
          © {new Date().getFullYear()} UniCare College Student Support System
        </p>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-7 animate-fade-up">
          <div className="lg:hidden flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-navy-900 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-navy-900">UniCare</h1>
              <p className="text-xs text-slate-500">Student Support & Cases</p>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-navy-900">
              Sign in to your portal
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Access student support cases, team collaboration, and analytics.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                College Email
              </label>
              <div className="relative">
                <Mail className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@unicare.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo Quick-Fill Helper */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick-Fill Demo Accounts (Password: Unicare@123)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="px-2.5 py-1 rounded-lg bg-navy-50 hover:bg-emerald-50 text-navy-800 hover:text-emerald-700 border border-navy-100 hover:border-emerald-200 text-xs font-medium transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            New student?{' '}
            <Link
              to="/register"
              className="font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
