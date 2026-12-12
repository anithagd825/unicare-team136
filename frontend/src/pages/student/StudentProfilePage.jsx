import React, { useEffect, useState } from 'react';
import { UserCircle, Save } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function StudentProfilePage() {
  const { user, studentProfile, refreshMe } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    program: '',
    semester: 1,
    hostelResident: false,
    hostelBlock: '',
    transportUser: false,
    transportRoute: '',
    guardianName: '',
    guardianPhone: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      program: studentProfile?.program || '',
      semester: studentProfile?.semester || 1,
      hostelResident: Boolean(studentProfile?.hostelResident),
      hostelBlock: studentProfile?.hostelBlock || '',
      transportUser: Boolean(studentProfile?.transportUser),
      transportRoute: studentProfile?.transportRoute || '',
      guardianName: studentProfile?.guardianName || '',
      guardianPhone: studentProfile?.guardianPhone || '',
    });
  }, [user, studentProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/students/profile', form);
      await refreshMe();
      toast.success('Student profile updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-navy-900 text-white flex items-center justify-center">
          <UserCircle className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Student Profile</h1>
          <p className="text-sm text-slate-600">
            {studentProfile?.studentId || 'Student ID'} • {user?.email}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Program</label>
            <input
              value={form.program}
              onChange={(e) => setForm({ ...form, program: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
            <input
              type="number"
              min={1}
              max={12}
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hostel Block / Room</label>
            <input
              value={form.hostelBlock}
              onChange={(e) => setForm({ ...form, hostelBlock: e.target.value, hostelResident: Boolean(e.target.value) })}
              placeholder="e.g., Block C - Room 312"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Transport Route</label>
            <input
              value={form.transportRoute}
              onChange={(e) => setForm({ ...form, transportRoute: e.target.value, transportUser: Boolean(e.target.value) })}
              placeholder="e.g., Route 4 - City Center"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Guardian Name</label>
            <input
              value={form.guardianName}
              onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Guardian Phone</label>
            <input
              value={form.guardianPhone}
              onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold rounded-lg"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
