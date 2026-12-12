import React, { useEffect, useState } from 'react';
import { Settings, Save, Bot } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function SystemSettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, aiRes] = await Promise.all([api.get('/settings'), api.get('/ai/status')]);
      setSettings(sRes.data.settings || []);
      setAiStatus(aiRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateSetting = async (setting, newVal) => {
    try {
      await api.put('/settings', {
        key: setting.key,
        value: newVal,
        label: setting.label,
        description: setting.description,
      });
      toast.success(`Saved "${setting.label || setting.key}".`);
      load();
    } catch {
      toast.error('Failed to save setting.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading system settings..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-600" /> System Settings
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">Configure institutional portal rules, SLAs, and inspect AI provider status.</p>
      </div>

      {aiStatus && (
        <div className="bg-navy-900 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bot className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-sm">AI Service Configuration Status</h3>
              <p className="text-xs text-slate-300 mt-1">
                External LLM API: <strong>{aiStatus.externalLlmConfigured ? aiStatus.activeExternalProvider : 'Not Configured (Using Local NLP/Rule Engine Fallback)'}</strong>
              </p>
              <p className="text-xs text-slate-400">Python Microservice Endpoint: {aiStatus.pythonServiceUrl}</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-600/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
            Local Fallback Ready
          </span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
        {settings.map((st) => (
          <div key={st._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">{st.label || st.key}</p>
              <p className="text-xs text-slate-500 mt-0.5">{st.description}</p>
            </div>
            {typeof st.value === 'boolean' ? (
              <button
                onClick={() => updateSetting(st, !st.value)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                  st.value ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {st.value ? 'Enabled' : 'Disabled'}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  defaultValue={st.value}
                  id={`setting-${st.key}`}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  onClick={() => {
                    const val = document.getElementById(`setting-${st.key}`).value;
                    updateSetting(st, isNaN(val) ? val : Number(val));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-navy-900 text-white text-xs font-semibold rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" /> Save
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
