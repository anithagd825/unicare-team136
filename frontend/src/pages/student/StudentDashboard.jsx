import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  PlusCircle,
  AlertCircle,
  CalendarClock,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatDateTime } from '../../utils/formatters';

const CHART_COLORS = ['#0F2942', '#059669', '#D97706', '#2563EB', '#DC2626', '#64748B'];

export default function StudentDashboard() {
  const { user, studentProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const summary = data?.summary || {};
  const statusData = data?.statusBreakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {studentProfile?.studentId ? `${studentProfile.studentId} • ` : ''}
            {studentProfile?.program || 'Unified Student Support Portal'}
          </p>
        </div>
        <Link
          to="/student/cases/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          Submit New Support Case
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Submitted" value={summary.total} icon={FolderKanban} accent="navy" />
        <StatCard title="Open Cases" value={summary.open} icon={AlertCircle} accent="amber" />
        <StatCard title="In Progress" value={summary.inProgress} icon={Clock} accent="blue" />
        <StatCard title="Resolved Cases" value={summary.resolved} icon={CheckCircle2} accent="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900">Recent Cases & Updates</h2>
            <Link to="/student/cases" className="text-xs font-semibold text-emerald-700 hover:underline">
              View All Cases →
            </Link>
          </div>
          {!data?.recentCases?.length ? (
            <p className="text-sm text-slate-500 py-6 text-center">No cases submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentCases.map((c) => (
                <Link
                  key={c._id}
                  to={`/cases/${c._id}`}
                  className="block p-4 rounded-lg border border-slate-200 hover:border-navy-300 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                      <StatusBadge status={c.status} />
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(c.updatedAt)}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1.5">{c.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {c.category} • {c.primaryDepartment?.name}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-navy-900 mb-2">Case Status Overview</h2>
            {statusData.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No status data yet.</p>
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} label>
                      {statusData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
              <CalendarClock className="w-4 h-4 text-emerald-600" /> Upcoming Follow-Ups
            </h3>
            {!data?.upcomingFollowUps?.length ? (
              <p className="text-xs text-slate-500">No upcoming follow-ups scheduled.</p>
            ) : (
              <div className="space-y-2">
                {data.upcomingFollowUps.map((f) => (
                  <div key={f._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <p className="font-semibold text-slate-900">{f.topic}</p>
                    <p className="text-slate-500 mt-0.5">
                      {f.case?.caseId} • {formatDateTime(f.scheduledFor)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
