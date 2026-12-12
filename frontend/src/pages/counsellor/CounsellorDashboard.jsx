import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, AlertTriangle, CalendarClock, HeartHandshake } from 'lucide-react';
import api from '../../services/api';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import { StatusBadge, PriorityBadge, ConfidentialBadge } from '../../components/Badges';
import { formatDateTime } from '../../utils/formatters';

export default function CounsellorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading confidential counselling portal..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="bg-indigo-950 text-white rounded-xl p-5 flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-200">
            <Lock className="w-3.5 h-3.5" /> Strict Confidentiality Isolation Enabled
          </div>
          <h1 className="text-2xl font-bold mt-1">Student Counselling & Wellbeing Portal</h1>
          <p className="text-xs text-indigo-200 mt-0.5">
            Personal support & wellbeing notes are isolated from academic and administrative roles.
          </p>
        </div>
        <Link to="/counsellor/cases" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg">
          Manage Confidential Cases
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Confidential Cases" value={s.totalConfidentialCases} icon={Lock} accent="navy" />
        <StatCard title="Active Support" value={s.activeCases} icon={HeartHandshake} accent="emerald" />
        <StatCard title="High / Urgent" value={s.highUrgentCases} icon={AlertTriangle} accent="red" />
        <StatCard title="Follow-ups Scheduled" value={s.scheduledFollowUps} icon={CalendarClock} accent="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">Active Confidential Cases</h2>
          {(data?.recentCases || []).map((c) => (
            <Link key={c._id} to={`/cases/${c._id}`} className="block p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
                {c.isConfidential && <ConfidentialBadge />}
              </div>
              <p className="text-sm font-semibold text-slate-900 mt-1">{c.title}</p>
              <p className="text-xs text-slate-500">Student: {c.student?.name}</p>
            </Link>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">Upcoming Follow-Up Sessions</h2>
          {!data?.upcomingFollowUps?.length ? (
            <p className="text-sm text-slate-500">No upcoming confidential follow-ups.</p>
          ) : (
            data.upcomingFollowUps.map((f) => (
              <div key={f._id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
                <p className="text-sm font-semibold text-slate-900">{f.topic}</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {f.case?.caseId} • {f.student?.name} • {formatDateTime(f.scheduledFor)} ({f.mode})
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
