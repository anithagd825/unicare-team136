import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { PriorityBadge, StatusBadge } from '../../components/Badges';

export default function StaffAssignmentPage() {
  const toast = useToast();
  const [cases, setCases] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selections, setSelections] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([api.get('/cases?limit=50'), api.get('/users/staff')]);
      setCases((cRes.data.cases || []).filter((c) => !['Resolved', 'Closed'].includes(c.status)));
      setStaff(sRes.data.staff || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const assign = async (caseId) => {
    const staffId = selections[caseId];
    if (!staffId) return toast.info('Select a staff member first.');
    try {
      await api.post(`/cases/${caseId}/assign`, { staffId });
      toast.success('Staff assigned.');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading department assignment queue..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Staff Assignment Queue</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Assign or reassign active department cases to faculty and staff members.
        </p>
      </div>

      {cases.length === 0 ? (
        <EmptyState title="No active cases" description="All department cases have been resolved." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
          {cases.map((c) => (
            <div key={c._id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Link to={`/cases/${c._id}`} className="font-mono text-xs font-bold text-navy-900 hover:underline">
                    {c.caseId}
                  </Link>
                  <StatusBadge status={c.status} />
                  <PriorityBadge priority={c.priority} />
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{c.title}</p>
                <p className="text-xs text-slate-500">
                  Current Owner: <strong>{c.assignedStaff?.name || 'Unassigned'}</strong> • Student: {c.student?.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selections[c._id] || c.assignedStaff?._id || ''}
                  onChange={(e) => setSelections({ ...selections, [c._id]: e.target.value })}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select staff...</option>
                  {staff.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.name} ({st.department?.code || st.role})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => assign(c._id)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Assign
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
