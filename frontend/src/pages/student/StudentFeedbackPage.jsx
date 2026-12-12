import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquareHeart } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { StatusBadge } from '../../components/Badges';

export default function StudentFeedbackPage() {
  const [resolvedCases, setResolvedCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/cases?status=Resolved&limit=50')
      .then((res) => setResolvedCases(res.data.cases || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading resolved cases..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <MessageSquareHeart className="w-6 h-6 text-emerald-600" />
          Resolution Feedback
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Select a resolved case to rate support quality and speed.
        </p>
      </div>

      {resolvedCases.length === 0 ? (
        <EmptyState
          title="No resolved cases yet"
          description="Once a support team resolves one of your cases, you can leave feedback here."
        />
      ) : (
        <div className="space-y-3">
          {resolvedCases.map((c) => (
            <div
              key={c._id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-base font-bold text-slate-900 mt-1">{c.title}</p>
                <p className="text-xs text-slate-500">{c.primaryDepartment?.name}</p>
              </div>
              <Link
                to={`/cases/${c._id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
              >
                <Star className="w-3.5 h-3.5" /> Review & Submit Feedback
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
