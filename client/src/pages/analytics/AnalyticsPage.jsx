import { useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Star,
} from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import StatCard from '../../components/common/StatCard';
import CategoryChart from '../../components/charts/CategoryChart';
import StatusTrendChart from '../../components/charts/StatusTrendChart';
import TeamWorkloadChart from '../../components/charts/TeamWorkloadChart';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .getOverview()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading analytics & institutional metrics...
      </div>
    );
  }

  const kpis = data?.kpis || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          Analytics & Performance Insights
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Role-scoped operational metrics across categories, teams, and SLA
          resolution times.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Cases"
          value={kpis.totalCases ?? 0}
          subtitle={`${kpis.openCases ?? 0} open / assigned`}
          icon={BarChart3}
          accent="navy"
        />
        <StatCard
          title="Avg Resolution Time"
          value={`${kpis.avgResolutionHours ?? 0}h`}
          subtitle="From creation to resolution"
          icon={Clock}
          accent="sky"
        />
        <StatCard
          title="Escalated / Urgent"
          value={(kpis.escalatedCases ?? 0) + (kpis.urgentCases ?? 0)}
          subtitle={`${kpis.escalatedCases ?? 0} escalated`}
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Student Satisfaction"
          value={kpis.avgStudentRating ? `${kpis.avgStudentRating} / 5` : 'N/A'}
          subtitle={`${kpis.resolvedOrClosedCases ?? 0} resolved cases`}
          icon={kpis.avgStudentRating ? Star : CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <StatusTrendChart data={data?.monthlyTrend || []} />
        <TeamWorkloadChart data={data?.byTeam || []} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <CategoryChart data={data?.byCategory || []} />

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Status & Priority Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Current distribution of visible cases
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              By Status
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(data?.byStatus || []).map((item) => (
                <div
                  key={item.status}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <span className="text-xs font-medium text-slate-700">
                    {item.status}
                  </span>
                  <span className="text-sm font-bold text-navy-900">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              By Priority
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(data?.byPriority || []).map((item) => (
                <div
                  key={item.priority}
                  className="p-3 rounded-xl bg-navy-50/60 border border-navy-100 text-center"
                >
                  <p className="text-xs text-slate-600">{item.priority}</p>
                  <p className="text-lg font-bold text-navy-900 mt-0.5">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
