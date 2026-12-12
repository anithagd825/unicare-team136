import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, UserX, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function HodDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading HOD department analytics..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">HOD Dashboard — {user?.department?.name || 'Department'}</h1>
          <p className="text-sm text-slate-600 mt-0.5">Monitor workload, assign staff, and review overdue risks.</p>
        </div>
        <Link to="/hod/assignments" className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold rounded-lg">
          Assign Unassigned Cases ({s.unassigned || 0})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Department Cases" value={s.total} icon={FolderKanban} accent="navy" />
        <StatCard title="Unassigned Queue" value={s.unassigned} icon={UserX} accent="amber" />
        <StatCard title="Overdue Cases" value={s.overdue} icon={Clock} accent="red" />
        <StatCard title="Resolved Cases" value={s.resolved} icon={CheckCircle2} accent="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-900 mb-4">Staff Workload & Performance</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.staffPerformance || []}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="open" name="Open" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy-900 flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> AI Delay Risk Watchlist
          </h2>
          {!data?.atRiskCases?.length ? (
            <p className="text-sm text-slate-500 py-6 text-center">No high-risk overdue cases flagged right now.</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {data.atRiskCases.map((r) => (
                <Link
                  key={r._id}
                  to={`/cases/${r._id}`}
                  className="block p-3 rounded-lg border border-amber-200 bg-amber-50/50 hover:bg-amber-50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-navy-900">{r.caseId}</span>
                    <span className="font-bold text-red-700">Risk {r.riskScore}/100 ({r.riskLevel})</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{r.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{r.reasons.join(' • ')}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
