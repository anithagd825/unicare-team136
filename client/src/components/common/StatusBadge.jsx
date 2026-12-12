const STATUS_STYLES = {
  Open: 'bg-sky-50 text-sky-700 border-sky-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-navy-50 text-navy-800 border-navy-200',
  'Awaiting Student': 'bg-amber-50 text-amber-700 border-amber-200',
  Escalated: 'bg-rose-50 text-rose-700 border-rose-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}
