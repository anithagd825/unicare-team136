import React, { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DepartmentManagementPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', code: '', description: '', contactEmail: '', slaHours: 48, isConfidentialUnit: false });

  const load = () => {
    setLoading(true);
    api
      .get('/departments')
      .then((res) => setDepartments(res.data.departments || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/departments', form);
      toast.success('Department added.');
      setForm({ name: '', code: '', description: '', contactEmail: '', slaHours: 48, isConfidentialUnit: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create department.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading departments..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-emerald-600" /> Department Management
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">Configure campus support teams, SLA targets, and confidentiality units.</p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Code</label>
          <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. LIB" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
          <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">SLA Hours</label>
          <input type="number" min={1} value={form.slaHours} onChange={(e) => setForm({ ...form, slaHours: Number(e.target.value) })} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg">
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((d) => (
          <div key={d._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-navy-50 text-navy-900">{d.code}</span>
              <span className="text-xs text-slate-500">SLA: {d.slaHours}h</span>
            </div>
            <h3 className="font-bold text-slate-900">{d.name}</h3>
            <p className="text-xs text-slate-600">{d.description || 'Campus support unit'}</p>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Total Cases: {d.metrics?.totalCases || 0}</span>
              <span>Open: {d.metrics?.openCases || 0}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
