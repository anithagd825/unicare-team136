import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Send, Sparkles } from 'lucide-react';
import { caseApi } from '../../api/caseApi';
import { useAuth } from '../../context/AuthContext';
import {
  CASE_CATEGORIES,
  CASE_PRIORITIES,
  DEPARTMENTS,
  TEAM_LABELS,
} from '../../constants/unicare';

export default function CreateCasePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [category, setCategory] = useState(CASE_CATEGORIES[0].name);
  const [priority, setPriority] = useState('Medium');
  const [department, setDepartment] = useState(user?.department || DEPARTMENTS[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedCategoryObj = CASE_CATEGORIES.find((c) => c.name === category);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await caseApi.createCase({
        title,
        description,
        category,
        priority,
        department,
      });
      navigate(`/cases/${res.case._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit support case');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          Raise a Support Case
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          A unique Case ID (<code className="font-semibold">UC-YYYY-XXXX</code>)
          will be generated automatically and routed to the right college team.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Category Cards */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <label className="block text-sm font-bold text-navy-900">
            1. Select Issue Category *
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            {CASE_CATEGORIES.map((cat) => {
              const active = category === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`text-left p-3.5 rounded-xl border transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-navy-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-navy-900">
                      {cat.name}
                    </span>
                    {cat.confidential && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        <Lock className="h-2.5 w-2.5" /> Confidential
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{cat.description}</p>
                </button>
              );
            })}
          </div>

          {selectedCategoryObj && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-navy-50 border border-navy-100 text-xs text-navy-900">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Auto-routed to:{' '}
                <strong>{TEAM_LABELS[selectedCategoryObj.team]}</strong>
              </span>
              {selectedCategoryObj.confidential && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                  <Lock className="h-3.5 w-3.5" /> Protected confidential access
                </span>
              )}
            </div>
          )}
        </div>

        {/* Case Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-navy-900">2. Case Details</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Urgency / Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CASE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Subject / Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary of your support request"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Detailed Description *
            </label>
            <textarea
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide context, dates, course codes, or any helpful details..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/cases')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting Case...' : 'Submit Support Case'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
