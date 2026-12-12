import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FolderKanban, CheckCircle2, ShieldAlert, Clock, Star } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const COLORS = ['#0F2942', '#059669', '#D97706', '#2563EB', '#DC2626', '#7C3AED'];

export default function PrincipalDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading institution-wide analytics..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Principal & Institution Overview</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time campus-wide case resolution, SLA trends, and department performance.
          </p>
        </div>
        <Link
          to="/principal/escalations"
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg"
        >
          Review Escalations ({s.escalatedCases || 0})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Students" value={s.totalStudents} icon={Users} accent="navy" />
        <StatCard title="Total Cases" value={s.totalCases} icon={FolderKanban} accent="blue" />
        <StatCard title="Open Cases" value={s.openCases} icon={Clock} accent="amber" />
        <StatCard title="Resolved Cases" value={s.resolvedCases} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Escalated" value={s.escalatedCases} icon={ShieldAlert} accent="red" />
        <StatCard
          title="Avg Resolution"
          value={`${s.avgResolutionHours || 0}h`}
          subtitle={s.avgRating ? `Rating: ${s.avgRating}/5 ★` : undefined}
          icon={Star}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-900 mb-4">Department-Wise Case Distribution</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentDistribution || []}>
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="open" name="Open" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="escalated" name="Escalated" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-900 mb-4">Monthly Case Trends</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.monthlyTrends || []}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#0F2942" strokeWidth={2.5} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#059669" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-900 mb-4">Category Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.categoryDistribution || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {(data?.categoryDistribution || []).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900">Predictive Delay Risk Alerts</h2>
            <span className="text-[11px] text-slate-500">Rule-based SLA monitoring</span>
          </div>
          {!data?.predictive?.atRiskCases?.length ? (
            <p className="text-sm text-slate-500 py-8 text-center">No cases currently flagged at SLA risk.</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {data.predictive.atRiskCases.map((r) => (
                <Link
                  key={r._id}
                  to={`/cases/${r._id}`}
                  className="block p-3 rounded-lg border border-red-200 bg-red-50/40 hover:bg-red-50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-navy-900">{r.caseId} • {r.department}</span>
                    <span className="font-bold text-red-700">Risk {r.riskScore}/100</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{r.title}</p>
                  <p className="text-xs text-slate-600">{r.reasons.join(' • ')}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
