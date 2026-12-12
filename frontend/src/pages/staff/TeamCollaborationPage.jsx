import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitMerge, Users, Link2 } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { StatusBadge, PriorityBadge } from '../../components/Badges';

export default function TeamCollaborationPage() {
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [unified, setUnified] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/students')
      .then((res) => {
        const list = res.data.students || [];
        setStudents(list);
        if (list[0]?.user?._id) {
          setSelectedStudentId(list[0].user._id);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    api.get(`/students/${selectedStudentId}/unified`).then((res) => setUnified(res.data));
  }, [selectedStudentId]);

  if (loading) return <LoadingSpinner label="Loading unified student collaboration view..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
            <GitMerge className="w-6 h-6 text-emerald-600" />
            Joined-Up Team Collaboration
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            View a student's unified cross-department case history (confidential counselling cases remain strictly isolated).
          </p>
        </div>

        <select
          value={selectedStudentId}
          onChange={(e) => setSelectedStudentId(e.target.value)}
          className="px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white font-medium"
        >
          {students.map((st) => (
            <option key={st._id} value={st.user?._id}>
              {st.studentId} — {st.user?.name} ({st.program})
            </option>
          ))}
        </select>
      </div>

      {unified && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2 h-fit">
            <h2 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-600" /> Unified Student Profile
            </h2>
            <div className="text-xs text-slate-700 space-y-1.5 pt-2">
              <p><strong>Name:</strong> {unified.student?.name}</p>
              <p><strong>Email:</strong> {unified.student?.email}</p>
              <p><strong>Student ID:</strong> {unified.profile?.studentId}</p>
              <p><strong>Program:</strong> {unified.profile?.program} (Sem {unified.profile?.semester})</p>
              <p><strong>Scholarship:</strong> {unified.profile?.scholarshipStatus}</p>
              {unified.profile?.hostelBlock && <p><strong>Hostel:</strong> {unified.profile.hostelBlock}</p>}
              {unified.profile?.transportRoute && <p><strong>Transport:</strong> {unified.profile.transportRoute}</p>}
            </div>

            {unified.relatedLinks?.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5" /> Cross-Department Links
                </p>
                {unified.relatedLinks.map((l) => (
                  <div key={l._id} className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs">
                    <p className="font-mono font-bold text-navy-900">
                      {l.sourceCase?.caseId} ↔ {l.targetCase?.caseId}
                    </p>
                    <p className="text-slate-600 mt-0.5">{l.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-navy-900">
              Authorized Connected Cases ({unified.cases?.length || 0})
            </h2>
            {(unified.cases || []).map((c) => (
              <Link
                key={c._id}
                to={`/cases/${c._id}`}
                className="block bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-navy-400"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-navy-900">{c.caseId}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <span className="text-xs font-medium text-slate-600">{c.primaryDepartment?.name}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1.5">{c.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assigned: {c.assignedStaff?.name || 'Unassigned'}
                  {c.secondaryDepartments?.length > 0 &&
                    ` • Collaborating: ${c.secondaryDepartments.map((d) => d.name).join(', ')}`}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
