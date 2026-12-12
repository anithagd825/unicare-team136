import React, { useEffect, useState } from 'react';
import { Tags, Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PRIORITIES } from '../../utils/formatters';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function CategoryManagementPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', description: '', defaultDepartment: '', defaultPriority: 'Medium', slaHours: 48 });

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, dRes] = await Promise.all([api.get('/categories'), api.get('/departments')]);
      setCategories(cRes.data.categories || []);
      setDepartments(dRes.data.departments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', { ...form, defaultDepartment: form.defaultDepartment || null });
      toast.success('Category added.');
      setForm({ name: '', description: '', defaultDepartment: '', defaultPriority: 'Medium', slaHours: 48 });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading categories..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <Tags className="w-6 h-6 text-emerald-600" /> Category Management
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">Manage issue categories, default routing departments, and SLAs.</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Default Department</label>
          <select value={form.defaultDepartment} onChange={(e) => setForm({ ...form, defaultDepartment: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="">Select department...</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Default Priority</label>
          <select value={form.defaultPriority} onChange={(e) => setForm({ ...form, defaultPriority: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">SLA Hours</label>
          <input type="number" min={1} value={form.slaHours} onChange={(e) => setForm({ ...form, slaHours: Number(e.target.value) })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Default Department</th>
              <th className="px-4 py-3">Default Priority</th>
              <th className="px-4 py-3">SLA</th>
              <th className="px-4 py-3">Confidentiality</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <tr key={cat._id}>
                <td className="px-4 py-3 font-semibold text-slate-900">{cat.name}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{cat.defaultDepartment?.name || '—'}</td>
                <td className="px-4 py-3 text-xs">{cat.defaultPriority}</td>
                <td className="px-4 py-3 text-xs">{cat.slaHours}h</td>
                <td className="px-4 py-3 text-xs">
                  {cat.requiresConfidentiality ? (
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">Strict Isolation</span>
                  ) : (
                    'Standard'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
