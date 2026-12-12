export const ROLE_LABELS = {
  STUDENT: 'Student',
  FACULTY: 'Faculty / Staff',
  HOD: 'Head of Department',
  ADMINISTRATION: 'Administration',
  COUNSELLOR: 'Student Counsellor',
  PRINCIPAL: 'Principal / Super Admin',
};

export const STATUS_COLORS = {
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  'Waiting for Student': 'bg-orange-50 text-orange-700 border-orange-200',
  'Waiting for Another Department': 'bg-purple-50 text-purple-700 border-purple-200',
  Escalated: 'bg-red-50 text-red-700 border-red-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const PRIORITY_COLORS = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-red-50 text-red-700 border-red-200',
};

export const CASE_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Waiting for Student',
  'Waiting for Another Department',
  'Escalated',
  'Resolved',
  'Closed',
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const CATEGORIES = [
  'Academic Issues',
  'Attendance Problems',
  'Fee and Scholarship Issues',
  'Examination Issues',
  'Hostel Issues',
  'Transport Issues',
  'Personal Support',
  'Mental Wellbeing Support',
  'Technical Issues',
  'Other Issues',
];

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
