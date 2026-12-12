import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DepartmentPerformancePage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading department performance..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Department Performance Comparison</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Compare SLA targets, active staff counts, open queues, and resolution rates across units.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">HOD</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">SLA (hrs)</th>
              <th className="px-4 py-3">Total Cases</th>
              <th className="px-4 py-3">Open</th>
              <th className="px-4 py-3">Resolved</th>
              <th className="px-4 py-3">Resolution Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {departments.map((d) => {
              const total = d.metrics?.totalCases || 0;
              const resolved = d.metrics?.resolvedCases || 0;
              const rate = total > 0 ? Math.round((resolved / total) * 100) : 100;
              return (
                <tr key={d._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-semibold text-navy-900">
                    {d.name} <span className="text-xs text-slate-400 font-mono">({d.code})</span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{d.headOfDepartment?.name || '—'}</td>
                  <td className="px-4 py-3.5">{d.metrics?.staffCount || 0}</td>
                  <td className="px-4 py-3.5">{d.slaHours}h</td>
                  <td className="px-4 py-3.5 font-semibold">{total}</td>
                  <td className="px-4 py-3.5 text-amber-700 font-semibold">{d.metrics?.openCases || 0}</td>
                  <td className="px-4 py-3.5 text-emerald-700 font-semibold">{resolved}</td>
                  <td className="px-4 py-3.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-xs font-bold">
                      {rate}%
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
