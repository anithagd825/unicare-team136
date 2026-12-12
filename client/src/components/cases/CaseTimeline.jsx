import { Clock, MessageSquare, ShieldAlert } from 'lucide-react';
import { ROLE_LABELS } from '../../constants/unicare';

export default function CaseTimeline({ activities = [], comments = [] }) {
  const merged = [
    ...activities.map((a) => ({
      id: `act-${a._id}`,
      kind: 'activity',
      createdAt: a.createdAt,
      actorName: a.actor?.name || 'System',
      actorRole: a.actor?.role,
      text: a.summary,
    })),
    ...comments
      .filter((c) => c.visibility === 'public')
      .map((c) => ({
        id: `com-${c._id}`,
        kind: 'comment',
        createdAt: c.createdAt,
        actorName: c.author?.name || 'User',
        actorRole: c.authorRole || c.author?.role,
        text: c.message,
      })),
  ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  if (merged.length === 0) {
    return (
      <p className="text-sm text-slate-400 py-4">
        No case history or public updates yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {merged.map((item) => (
        <div key={item.id} className="flex gap-3">
          <div
            className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              item.kind === 'comment'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-navy-50 text-navy-700 border border-navy-200'
            }`}
          >
            {item.kind === 'comment' ? (
              <MessageSquare className="h-4 w-4" />
            ) : item.text.toLowerCase().includes('escalat') ? (
              <ShieldAlert className="h-4 w-4 text-rose-600" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
          <div
            className={`flex-1 rounded-2xl p-3.5 border ${
              item.kind === 'comment'
                ? 'bg-white border-slate-200 shadow-2xs'
                : 'bg-slate-50/80 border-slate-200/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-navy-900">
                  {item.actorName}
                </span>
                {item.actorRole && (
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-navy-50 text-navy-700 font-medium">
                    {ROLE_LABELS[item.actorRole] || item.actorRole}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-line">
              {item.text}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
