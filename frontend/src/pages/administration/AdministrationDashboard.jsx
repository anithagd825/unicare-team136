import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Clock, CheckCircle2, FileCheck2 } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import { StatusBadge, PriorityBadge } from '../../components/Badges';

export default function AdministrationDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading administration portal..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Administration & Finance Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage fee clearances, scholarships, document verification, and cross-team requests.
          </p>
        </div>
        <Link to="/administration/documents" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg">
          Verify Documents ({s.pendingDocumentVerifications || 0})
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Admin Cases" value={s.totalAdminCases} icon={FolderKanban} accent="navy" />
        <StatCard title="Open Requests" value={s.openAdminCases} icon={Clock} accent="amber" />
        <StatCard title="Resolved Cases" value={s.resolvedAdminCases} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Pending Doc Checks" value={s.pendingDocumentVerifications} icon={FileCheck2} accent="blue" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-navy-900">Recent Administrative & Fee Cases</h2>
          <Link to="/administration/requests" className="text-xs font-semibold text-emerald-700 hover:underline">
            View All →
          </Link>
        </div>
        <div className="space-y-3">
          {(data?.recentCases || []).map((c) => (
            <Link key={c._id} to={`/cases/${c._id}`} className="block p-4 rounded-lg border border-slate-200 hover:bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
              </div>
              <p className="text-sm font-semibold text-slate-900 mt-1">{c.title}</p>
              <p className="text-xs text-slate-500">{c.student?.name} • {c.category}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
