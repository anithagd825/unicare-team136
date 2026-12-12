import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, AlertTriangle, CalendarClock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import { StatusBadge, PriorityBadge } from '../../components/Badges';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

export default function StaffDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading staff dashboard..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Staff Workspace — {user?.name}</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          {user?.department?.name || 'Department Support'} • {data?.departmentQueueCount || 0} unassigned case(s) in department queue
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Assigned Cases" value={s.assignedCases} icon={Briefcase} accent="navy" />
        <StatCard title="Pending Cases" value={s.pendingCases} icon={Clock} accent="blue" />
        <StatCard title="Urgent Cases" value={s.urgentCases} icon={AlertTriangle} accent="red" />
        <StatCard title="Follow-ups Due" value={s.followUpsRequired} icon={CalendarClock} accent="emerald" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-navy-900">Your Active Assigned Cases</h2>
          <Link to="/staff/cases" className="text-xs font-semibold text-emerald-700 hover:underline">
            View All Assigned →
          </Link>
        </div>
        {!data?.recentCases?.length ? (
          <p className="text-sm text-slate-500 py-6 text-center">No cases currently assigned to you.</p>
        ) : (
          <div className="space-y-3">
            {data.recentCases.map((c) => (
              <Link
                key={c._id}
                to={`/cases/${c._id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-lg border border-slate-200 hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1">{c.title}</p>
                  <p className="text-xs text-slate-500">Student: {c.student?.name} • {c.category}</p>
                </div>
                <span className="text-xs text-slate-400">Updated {formatDate(c.updatedAt)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
