import React from 'react';
import { Clock, Building2 } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

export default function CaseTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No timeline events recorded yet.</p>;
  }

  return (
    <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {history.map((item) => (
        <div key={item._id} className="relative">
          <span className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-emerald-600 ring-4 ring-white" />
          <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{item.action}</span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3 h-3" />
                {formatDateTime(item.createdAt)}
              </span>
            </div>
            {item.details && <p className="text-sm text-slate-600 mt-1">{item.details}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
              <span>
                By <strong className="text-slate-700">{item.actor?.name || 'System'}</strong> ({item.actorRole})
              </span>
              {item.department?.name && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  {item.department.name}
                </span>
              )}
              {item.newValue && (
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium">
                  {item.previousValue ? `${item.previousValue} → ${item.newValue}` : item.newValue}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
