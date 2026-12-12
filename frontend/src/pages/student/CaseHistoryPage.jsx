import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitMerge, Link2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { StatusBadge, PriorityBadge, ConfidentialBadge } from '../../components/Badges';
import { formatDate } from '../../utils/formatters';

export default function CaseHistoryPage() {
  const { user } = useAuth();
  const [unified, setUnified] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?._id) return;
    api
      .get(`/students/${user._id}/unified`)
      .then((res) => setUnified(res.data))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <LoadingSpinner label="Loading your connected case history..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Unified Case History</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Your connected cross-department support timeline under one unified student profile.
        </p>
      </div>

      {unified?.relatedLinks?.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
            <GitMerge className="w-4 h-4" /> Connected Multi-Department Case Links
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unified.relatedLinks.map((rel) => (
              <div key={rel._id} className="bg-white rounded-lg border border-emerald-200 p-3 text-xs space-y-1">
                <div className="flex items-center gap-2 font-mono font-bold text-navy-900">
                  <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{rel.sourceCase?.caseId}</span>
                  <span>↔</span>
                  <span>{rel.targetCase?.caseId}</span>
                </div>
                <p className="text-slate-600">{rel.note || rel.relationshipType}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {(unified?.cases || []).map((c) => (
          <Link
            key={c._id}
            to={`/cases/${c._id}`}
            className="block bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-navy-400 transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
                {c.isConfidential && <ConfidentialBadge />}
              </div>
              <span className="text-xs text-slate-500">Submitted {formatDate(c.createdAt)}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-2">{c.title}</h3>
            <p className="text-xs text-slate-600 mt-1">
              Primary Team: <strong>{c.primaryDepartment?.name}</strong>
              {c.secondaryDepartments?.length > 0 &&
                ` • Collaborating: ${c.secondaryDepartments.map((d) => d.name).join(', ')}`}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
