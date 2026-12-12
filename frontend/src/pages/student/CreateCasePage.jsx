import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Upload, Lock, Send } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES, PRIORITIES } from '../../utils/formatters';

export default function CreateCasePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [departments, setDepartments] = useState([]);
  const [myExistingCases, setMyExistingCases] = useState([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Academic Issues');
  const [priority, setPriority] = useState('Medium');
  const [primaryDepartmentId, setPrimaryDepartmentId] = useState('');
  const [relatedCaseId, setRelatedCaseId] = useState('');
  const [files, setFiles] = useState([]);

  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/departments').then((r) => setDepartments(r.data.departments || [])).catch(() => {});
    api.get('/cases?limit=20').then((r) => setMyExistingCases(r.data.cases || [])).catch(() => {});
  }, []);

  const runAiClassification = async () => {
    if (!title.trim() && !description.trim()) {
      toast.info('Enter a title or description first so AI can analyze it.');
      return;
    }
    setAnalyzing(true);
    try {
      const { data } = await api.post('/ai/classify', { title, description });
      setAiSuggestion(data);
      if (data.suggestedCategory) setCategory(data.suggestedCategory);
      if (data.suggestedPriority) setPriority(data.suggestedPriority);
      if (data.suggestedDepartmentId) setPrimaryDepartmentId(data.suggestedDepartmentId);
      toast.success('AI classification applied! Review or adjust before submitting.');
    } catch {
      toast.error('AI analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/cases', {
        title,
        description,
        category,
        priority,
        primaryDepartmentId: primaryDepartmentId || undefined,
        relatedCaseId: relatedCaseId || undefined,
      });

      const createdCase = data.case;
      if (files.length > 0) {
        const formData = new FormData();
        for (const f of files) formData.append('files', f);
        await api.post(`/documents/case/${createdCase._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success(`Case ${createdCase.caseId} submitted successfully!`);
      navigate(`/cases/${createdCase._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit support request.');
    } finally {
      setSubmitting(false);
    }
  };

  const isConfidentialCategory = ['Personal Support', 'Mental Wellbeing Support'].includes(category);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Create New Support Case</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Describe your issue once—UniCare routes it to the right department and keeps your case history connected.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Case Title *</label>
          <input
            required
            minLength={4}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Medical Attendance Condonation for Semester 6 Labs"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700">Detailed Description *</label>
            <button
              type="button"
              onClick={runAiClassification}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzing ? 'Analyzing...' : 'AI Auto-Classify & Suggest'}
            </button>
          </div>
          <textarea
            required
            minLength={10}
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain your situation, relevant dates, course codes, or deadlines..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900"
          />
        </div>

        {aiSuggestion && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" /> AI Classification Result
              </span>
              <span className="font-mono text-[11px] text-emerald-700">{aiSuggestion.provider}</span>
            </div>
            <p>{aiSuggestion.confidenceNote}</p>
            {aiSuggestion.keywords?.length > 0 && (
              <p>
                <strong>Detected Keywords:</strong> {aiSuggestion.keywords.join(', ')}
              </p>
            )}
            {aiSuggestion.requiresHumanReview && (
              <p className="text-amber-800 font-semibold">
                Human review recommended due to urgency or confidential wellbeing signal.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Department</label>
            <select
              value={primaryDepartmentId}
              onChange={(e) => setPrimaryDepartmentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Auto-Route by Category</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        {isConfidentialCategory && (
          <div className="p-3.5 rounded-lg bg-indigo-50 border border-indigo-200 flex items-start gap-2.5 text-xs text-indigo-900">
            <Lock className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
            <span>
              <strong>Confidentiality Protection Active:</strong> Cases in "{category}" are strictly isolated and visible only to you and authorized Student Counsellors.
            </span>
          </div>
        )}

        {!isConfidentialCategory && myExistingCases.filter((c) => !c.isConfidential).length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Link to Existing Related Case (Optional)
            </label>
            <select
              value={relatedCaseId}
              onChange={(e) => setRelatedCaseId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">None (Standalone Request)</option>
              {myExistingCases
                .filter((c) => !c.isConfidential)
                .map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.caseId} — {c.title}
                  </option>
                ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Supporting Documents (PDF, PNG, JPG, DOCX — Max 5MB each)
          </label>
          <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-4 text-sm text-slate-600 hover:border-navy-700 cursor-pointer bg-slate-50">
            <Upload className="w-4 h-4 text-navy-900" />
            <span>
              {files.length > 0
                ? `${files.length} file(s) selected: ${Array.from(files).map((f) => f.name).join(', ')}`
                : 'Click to attach supporting certificates, fee receipts, or screenshots'}
            </span>
            <input type="file" multiple className="hidden" onChange={(e) => setFiles(e.target.files)} />
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Submit Support Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
