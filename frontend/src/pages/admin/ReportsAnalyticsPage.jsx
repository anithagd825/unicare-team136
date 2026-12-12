import React, { useEffect, useState } from 'react';
import { Download, Star } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import CaseListView from '../../components/CaseListView';

export default function ReportsAnalyticsPage() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/feedback')
      .then((res) => setFeedbacks(res.data.feedbacks || []))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    const { data } = await api.get('/cases?limit=100');
    const rows = [
      ['Case ID', 'Title', 'Category', 'Department', 'Priority', 'Status', 'Created At'].join(','),
      ...(data.cases || []).map((c) =>
        [
          c.caseId,
          `"${(c.title || '').replace(/"/g, '""')}"`,
          `"${c.category}"`,
          `"${c.primaryDepartment?.name || ''}"`,
          c.priority,
          c.status,
          c.createdAt,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unicare-cases-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <CaseListView
        title="Reports & Institutional Case Explorer"
        subtitle="Audit campus-wide cases and export reports for institutional review."
        headerAction={
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg"
          >
            <Download className="w-4 h-4" /> Export CSV Report
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <Star className="w-4 h-4 text-emerald-600" /> Recent Student Satisfaction Feedback
        </h2>
        {loading ? (
          <LoadingSpinner label="Loading feedback..." />
        ) : feedbacks.length === 0 ? (
          <p className="text-sm text-slate-500">No student feedback submitted yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {feedbacks.map((f) => (
              <div key={f._id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-navy-900">{f.case?.caseId}</span>
                  <span className="font-bold text-emerald-700">{f.rating} / 5 ★</span>
                </div>
                <p className="font-semibold text-slate-900 mt-1">{f.case?.title}</p>
                {f.comments && <p className="text-slate-600 mt-1 italic">"{f.comments}"</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
