import React from 'react';
import { Bot, GitMerge, Bell, FileCheck2, BarChart3, ShieldAlert } from 'lucide-react';

export default function FeaturesPage() {
  const features = [
    {
      icon: Bot,
      title: 'Smart Case Classification & Routing',
      detail: 'Analyzes case title & description to suggest category, department, priority, and keywords—supporting optional LLM APIs with an automatic local NLP fallback.',
    },
    {
      icon: ShieldAlert,
      title: 'Smart Priority & Risk Monitoring',
      detail: 'Identifies urgent deadlines, flags sensitive wellbeing requests for human review, and monitors SLA overdue risk and department workload.',
    },
    {
      icon: GitMerge,
      title: 'Cross-Department Case Linking',
      detail: 'Link related cases for the same student across Academic, Administration, Exam Cell, Hostel, and Transport with synchronized notifications.',
    },
    {
      icon: FileCheck2,
      title: 'Document Upload & Verification',
      detail: 'Students securely attach PDFs or images; Administration verifies medical certificates, fee receipts, and clearance records.',
    },
    {
      icon: Bell,
      title: 'Real-Time In-App Notifications',
      detail: 'Automatic alerts on submissions, assignments, info requests, escalations, follow-ups, and related-case updates.',
    },
    {
      icon: BarChart3,
      title: 'Role-Tailored Dashboards & Analytics',
      detail: 'Live MongoDB charts for monthly trends, department comparisons, average resolution hours, and student feedback ratings.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-navy-900">Platform Capabilities</h1>
        <p className="text-slate-600 mt-2">
          Everything required for modern college student support, coordination, and institutional oversight.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <Icon className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-bold text-navy-900">{f.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
