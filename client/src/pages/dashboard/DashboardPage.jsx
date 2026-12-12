import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Lock,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { analyticsApi } from '../../api/analyticsApi';
import { caseApi } from '../../api/caseApi';
import { ROLE_LABELS, TEAM_LABELS } from '../../constants/unicare';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import CategoryChart from '../../components/charts/CategoryChart';

export default function DashboardPage() {
  const { user, isStaff } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [recentCases, setRecentCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.getOverview(),
      caseApi.getCases({ limit: 6 }),
    ])
      .then(([analyticsData, caseData]) => {
        setAnalytics(analyticsData);
        setRecentCases(caseData.cases || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const kpis = analytics?.kpis || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-navy-900 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
            {ROLE_LABELS[user?.role]} • {user?.department}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-navy-100">
            {isStaff
              ? 'Monitor assigned cases, coordinate across support teams, and track follow-ups.'
              : 'Raise a support request anytime and track real-time updates from college teams.'}
          </p>
        </div>

        {user?.role !== 'principal' && (
          <Link
            to="/cases/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm shadow-sm transition shrink-0"
          >
            <Plus className="h-4.5 w-4.5" />
            Raise Support Case
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Visible Cases"
          value={loading ? '—' : kpis.totalCases ?? 0}
          subtitle="Scoped to your role & team"
          icon={FolderKanban}
          accent="navy"
        />
        <StatCard
          title="Active / In Progress"
          value={loading ? '—' : (kpis.openCases ?? 0) + (kpis.inProgressCases ?? 0)}
          subtitle={`${kpis.followUpsDue ?? 0} with scheduled follow-ups`}
          icon={Clock}
          accent="sky"
        />
        <StatCard
          title="Urgent / Escalated"
          value={loading ? '—' : (kpis.urgentCases ?? 0) + (kpis.escalatedCases ?? 0)}
          subtitle={`${kpis.escalatedCases ?? 0} escalated to leadership`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Resolved & Closed"
          value={loading ? '—' : kpis.resolvedOrClosedCases ?? 0}
          subtitle={
            kpis.avgResolutionHours
              ? `Avg resolution: ${kpis.avgResolutionHours} hrs`
              : 'Resolution metrics active'
          }
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Recent Cases & Category Overview */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Recent Support Cases
              </h2>
              <p className="text-xs text-slate-500">
                Latest updates across your accessible queue
              </p>
            </div>
            <Link
              to="/cases"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Loading cases...
              </div>
            ) : recentCases.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No cases found yet.
              </div>
            ) : (
              recentCases.map((c) => (
                <Link
                  key={c._id}
                  to={`/cases/${c._id}`}
                  className="block px-5 py-4 hover:bg-slate-50/80 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-navy-50 text-navy-800 border border-navy-100">
                        {c.caseId}
                      </span>
                      {c.isConfidential && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200"
                          title="Confidential case"
                        >
                          <Lock className="h-3 w-3" /> Private
                        </span>
                      )}
                      <p className="text-sm font-semibold text-navy-900 truncate">
                        {c.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {c.category} • Team:{' '}
                      <strong className="text-slate-700">
                        {TEAM_LABELS[c.assignedTeam] || c.assignedTeam}
                      </strong>
                    </span>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div>
          <CategoryChart data={analytics?.byCategory || []} />
        </div>
      </div>
    </div>
  );
}
