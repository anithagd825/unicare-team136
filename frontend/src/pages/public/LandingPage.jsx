import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  GitMerge,
  Bot,
  Lock,
  BarChart3,
  Clock,
  ArrowRight,
  CheckCircle2,
  Building2,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-navy-900 text-white py-20 px-4 sm:px-6 lg:px-8 border-b border-navy-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              One Student • Multiple Support Teams • One Connected Case History
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mt-5 leading-tight">
              Intelligent Joined-Up Student Support for Modern Campuses
            </h1>
            <p className="text-slate-300 text-lg mt-5 leading-relaxed">
              UniCare eliminates departmental silos by uniting Academic Affairs, Administration, Exam Cell, Hostel, Transport, IT, and Confidential Counselling inside one connected case management platform.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-sm transition-colors"
              >
                Student Registration
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-navy-900 hover:bg-slate-100 font-semibold rounded-lg transition-colors"
              >
                Portal Login & Demo Accounts
              </Link>
            </div>
          </div>

          {/* Connected Case Architecture Card */}
          <div className="bg-navy-800/80 border border-navy-700 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-700 pb-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
                  Live Joined-Up Workflow
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">Unified Student Case Graph</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-medium">
                UC-2026-0001
              </span>
            </div>
            <div className="space-y-3">
              {[
                {
                  dept: 'Academic Affairs',
                  title: 'Medical Attendance Condonation',
                  status: 'Waiting for Another Department',
                  color: 'border-l-emerald-400',
                },
                {
                  dept: 'Administration & Finance',
                  title: 'Linked Scholarship Fee Clearance',
                  status: 'In Progress • Linked Case',
                  color: 'border-l-amber-400',
                },
                {
                  dept: 'Student Counselling & Wellbeing',
                  title: 'Confidential Exam Stress Support',
                  status: 'Strictly Isolated • Counsellor Only',
                  color: 'border-l-indigo-400',
                },
              ].map((item) => (
                <div
                  key={item.dept}
                  className={`bg-navy-900/90 border border-navy-700 border-l-4 ${item.color} rounded-lg p-3.5`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">{item.dept}</span>
                    <span>{item.status}</span>
                  </div>
                  <p className="text-sm font-medium text-white mt-1">{item.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-navy-900">Built for Seamless Campus Coordination</h2>
          <p className="text-slate-600 mt-2">
            Every student request is tracked end-to-end with smart AI classification, cross-department collaboration, and strict privacy boundaries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          {[
            {
              icon: GitMerge,
              title: 'Multi-Department Collaboration',
              desc: 'Link related academic, fee, hostel, and exam cases under a unified student profile while keeping separate case IDs and departmental accountability.',
            },
            {
              icon: Bot,
              title: 'AI Classification & Summaries',
              desc: 'Automatically suggest issue categories, departments, urgency signals, concise case summaries, and transparent SLA delay risk alerts.',
            },
            {
              icon: Lock,
              title: 'Counselling Confidentiality',
              desc: 'Personal and mental wellbeing records are isolated at the backend API level—visible strictly to the student and authorized Student Counsellors.',
            },
            {
              icon: Clock,
              title: 'SLA & Escalation Tracking',
              desc: 'Automated due dates, overdue case alerts for HODs, and escalation queues for the Principal ensure nothing falls through the cracks.',
            },
            {
              icon: BarChart3,
              title: 'Institutional Decision Analytics',
              desc: 'Real-time Recharts visualizations across department workload, monthly trends, resolution times, and student satisfaction ratings.',
            },
            {
              icon: Building2,
              title: '6 Role-Tailored Portals',
              desc: 'Dedicated dashboards and permissions for Students, Faculty/Staff, HODs, Administration, Counsellors, and the Principal.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-navy-900">{card.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white border-t border-slate-200 py-14 px-4">
        <div className="max-w-5xl mx-auto bg-navy-900 text-white rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl font-bold">Ready to experience joined-up student support?</h3>
            <p className="text-slate-300 text-sm mt-1.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Try any of the 6 role portals instantly with built-in demo credentials.
            </p>
          </div>
          <Link
            to="/login"
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg whitespace-nowrap"
          >
            Launch UniCare Portal
          </Link>
        </div>
      </section>
    </div>
  );
}
