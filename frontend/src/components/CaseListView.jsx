import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronLeft, ChevronRight, ArrowUpDown, Eye } from 'lucide-react';
import api from '../services/api';
import { CASE_STATUSES, PRIORITIES, CATEGORIES, formatDate } from '../utils/formatters';
import { StatusBadge, PriorityBadge, ConfidentialBadge } from './Badges';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';

export default function CaseListView({
  title = 'Support Cases',
  subtitle = 'Search, filter, and manage joined-up student support cases.',
  defaultFilters = {},
  headerAction = null,
}) {
  const [cases, setCases] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(defaultFilters.status || '');
  const [priority, setPriority] = useState(defaultFilters.priority || '');
  const [category, setCategory] = useState(defaultFilters.category || '');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        sortBy,
        sortOrder,
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
        ...(category ? { category } : {}),
        ...(defaultFilters.assignedToMe ? { assignedToMe: 'true' } : {}),
        ...(defaultFilters.unassignedOnly ? { unassignedOnly: 'true' } : {}),
        ...(defaultFilters.overdueOnly ? { overdueOnly: 'true' } : {}),
      };
      const { data } = await api.get('/cases', { params });
      setCases(data.cases || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch {
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [page, status, priority, category, sortBy, sortOrder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCases();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
          <p className="text-sm text-slate-600 mt-0.5">{subtitle}</p>
        </div>
        {headerAction}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Case ID or title..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">All Statuses</option>
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-sm font-medium rounded-lg"
          >
            <Filter className="w-4 h-4" />
            Apply
          </button>
        </form>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading cases..." />
      ) : cases.length === 0 ? (
        <EmptyState
          title="No matching cases"
          description="Try adjusting your search query or clearing active filters."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-4 py-3">Case ID</th>
                  <th className="px-4 py-3">Title & Category</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">
                    <button
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                      className="inline-flex items-center gap-1 hover:text-navy-900"
                    >
                      Priority <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {cases.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
                      {c.caseId}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/cases/${c._id}`}
                          className="font-semibold text-slate-900 hover:text-emerald-700 line-clamp-1"
                        >
                          {c.title}
                        </Link>
                        {c.isConfidential && <ConfidentialBadge />}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.category} {c.student?.name ? `• ${c.student.name}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <span className="font-medium">{c.primaryDepartment?.name || '—'}</span>
                      {c.secondaryDepartments?.length > 0 && (
                        <span className="block text-[11px] text-purple-700">
                          +{c.secondaryDepartments.length} collaborating dept(s)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(c.updatedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/cases/${c._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-navy-900 bg-slate-100 hover:bg-navy-900 hover:text-white rounded-lg transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 bg-slate-50">
            <span>
              Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages || 1}</strong> ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= (pagination.totalPages || 1)}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded border border-slate-300 bg-white disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
