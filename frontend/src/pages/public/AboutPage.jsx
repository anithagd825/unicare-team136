import React from 'react';
import { ShieldCheck, Users, Layers, Lock } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="text-center max-w-3xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          About UniCare
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-navy-900 mt-4">
          Why Colleges Need Joined-Up Student Support
        </h1>
        <p className="text-slate-600 mt-4 text-base leading-relaxed">
          In traditional institutions, students bounce between Academic Offices, Fee Counters, Hostel Wardens, and Examination Cells—repeating their story and documents at every desk. UniCare connects these teams around one shared case history.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: Layers,
            title: 'One Student, Connected History',
            text: 'A single student profile links related cases across departments—for example, connecting an attendance condonation request with a pending scholarship fee hold—so teams act with full context.',
          },
          {
            icon: Users,
            title: 'Clear Ownership & Referrals',
            text: 'Every case retains one primary responsible department and staff member, while allowing secondary department referrals and internal team discussions.',
          },
          {
            icon: Lock,
            title: 'Privacy by Architecture',
            text: 'Confidential personal and mental wellbeing cases are isolated on the backend so academic or administrative staff can never view sensitive counselling notes.',
          },
          {
            icon: ShieldCheck,
            title: 'Accountability & Transparency',
            text: 'Full audit timelines, SLA deadlines, HOD resolution approvals, and student feedback loops drive measurable improvements across the institution.',
          },
        ].map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-emerald-600" />
              </div>
              <h3 className="font-bold text-navy-900 text-lg">{b.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{b.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
