import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export default function FollowUpManagementPage({ title = 'Follow-up Management', subtitle = 'Track and complete scheduled student follow-ups.' }) {
  const toast = useToast();
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/follow-ups')
      .then((res) => setFollowUps(res.data.followUps || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markStatus = async (id, status) => {
    try {
      await api.patch(`/follow-ups/${id}`, { status });
      toast.success(`Follow-up marked ${status}.`);
      load();
    } catch {
      toast.error('Failed to update follow-up.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading follow-ups..." />;

  return (
    <div className="space-y-5 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <CalendarClock className="w-6 h-6 text-emerald-600" /> {title}
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>
      </div>

      {followUps.length === 0 ? (
        <EmptyState title="No follow-ups scheduled" description="Follow-ups scheduled from Case Details will appear here." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
          {followUps.map((f) => (
            <div key={f._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <Link to={`/cases/${f.case?._id}`} className="font-mono font-bold text-navy-900 hover:underline">
                    {f.case?.caseId}
                  </Link>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 capitalize">{f.status}</span>
                  <span className="text-slate-500">{f.mode}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{f.topic}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Student: {f.student?.name} • Scheduled: {formatDateTime(f.scheduledFor)}
                </p>
              </div>

              {f.status === 'scheduled' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => markStatus(f._id, 'completed')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                  </button>
                  <button
                    onClick={() => markStatus(f._id, 'missed')}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
                  >
                    Missed
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
