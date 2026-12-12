import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Lock, FolderKanban, CalendarClock } from 'lucide-react';
import { caseApi } from '../../api/caseApi';
import { useAuth } from '../../context/AuthContext';
import {
  CASE_CATEGORIES,
  CASE_PRIORITIES,
  CASE_STATUSES,
  TEAM_LABELS,
} from '../../constants/unicare';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import EmptyState from '../../components/common/EmptyState';

export default function CasesListPage() {
  const { user, isStaff } = useAuth();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    category: '',
    view: '',
  });

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '')
    );
    caseApi
      .getCases(params)
      .then((data) => setCases(data.cases || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters]);

  const tabs = isStaff
    ? [
        { label: 'All Accessible', value: '' },
        { label: 'Assigned to Me', value: 'assigned_to_me' },
        { label: 'Unassigned', value: 'unassigned' },
        { label: 'Escalated', value: 'escalated' },
        { label: 'Follow-Up Due', value: 'followup_due' },
      ]
    : [
        { label: 'All My Cases', value: '' },
        { label: 'Follow-Ups Scheduled', value: 'followup_due' },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            {isStaff ? 'Support Case Queue' : 'My Support Cases'}
          </h1>
          <p className="text-sm text-slate-500">
            {isStaff
              ? 'Collaborate across college teams with shared history and internal notes'
              : 'Track status, replies, and resolution progress for your requests'}
          </p>
        </div>

        {user?.role !== 'principal' && (
          <Link
            to="/cases/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition"
          >
            <Plus className="h-4 w-4" />
            Raise Support Case
          </Link>
        )}
      </div>

      {/* View Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilters((p) => ({ ...p, view: tab.value }))}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              filters.view === tab.value
                ? 'bg-navy-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-navy-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search Case ID or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) =>
            setFilters((p) => ({ ...p, category: e.target.value }))
          }
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Categories</option>
          {CASE_CATEGORIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Statuses</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) =>
            setFilters((p) => ({ ...p, priority: e.target.value }))
          }
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Priorities</option>
          {CASE_PRIORITIES.map((pr) => (
            <option key={pr} value={pr}>
              {pr}
            </option>
          ))}
        </select>
      </div>

      {/* Cases Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
          Loading support cases...
        </div>
      ) : cases.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching support cases"
          description="Try clearing a filter or raise a new support case."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Case ID</th>
                  <th className="py-3.5 px-4">Issue & Student</th>
                  <th className="py-3.5 px-4">Category & Team</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {cases.map((c) => (
                  <tr
                    key={c._id}
                    className="hover:bg-navy-50/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Link
                        to={`/cases/${c._id}`}
                        className="font-bold text-navy-800 hover:text-emerald-700"
                      >
                        {c.caseId}
                      </Link>
                      {c.isConfidential && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
                          <Lock className="h-2.5 w-2.5" /> Confidential
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <Link
                        to={`/cases/${c._id}`}
                        className="font-semibold text-navy-900 hover:text-emerald-700 line-clamp-1"
                      >
                        {c.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.student?.name} ({c.student?.studentId || c.department})
                      </p>
                      {c.followUpDate && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                          <CalendarClock className="h-3 w-3" />
                          Follow-up:{' '}
                          {new Date(c.followUpDate).toLocaleDateString()}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-slate-800">
                        {c.category}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {TEAM_LABELS[c.assignedTeam] || c.assignedTeam}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {c.assignedTo ? (
                        <span className="font-medium text-navy-900">
                          {c.assignedTo.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
