import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { TEAM_LABELS } from '../../constants/unicare';

export default function TeamWorkloadChart({ data = [] }) {
  const formatted = data.map((d) => ({
    ...d,
    label: (TEAM_LABELS[d.team] || d.team).split(' ')[0],
  }));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
      <h3 className="text-base font-bold text-navy-900 mb-1">
        Support Team Workload
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Active vs resolved cases per support team
      </p>
      <div className="h-64">
        {formatted.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            No team data available yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={formatted} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#0f172a' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="active" name="Active" fill="#163761" radius={[6, 6, 0, 0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
