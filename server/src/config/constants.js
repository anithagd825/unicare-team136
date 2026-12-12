export const ROLES = {
  STUDENT: 'student',
  FACULTY: 'faculty',
  HOD: 'hod',
  ADMIN: 'admin',
  COUNSELLOR: 'counsellor',
  PRINCIPAL: 'principal',
};

export const ROLE_LIST = Object.values(ROLES);

export const STAFF_ROLES = [
  ROLES.FACULTY,
  ROLES.HOD,
  ROLES.ADMIN,
  ROLES.COUNSELLOR,
  ROLES.PRINCIPAL,
];

export const SUPPORT_TEAMS = {
  ACADEMIC: 'academic',
  COUNSELLING: 'counselling',
  ADMINISTRATION: 'administration',
  FINANCE: 'finance',
  FACILITIES: 'facilities',
  IT_SUPPORT: 'it_support',
  EXECUTIVE: 'executive',
  NONE: 'none',
};

export const SUPPORT_TEAM_LIST = Object.values(SUPPORT_TEAMS);

export const ASSIGNABLE_TEAMS = SUPPORT_TEAM_LIST.filter(
  (t) => t !== SUPPORT_TEAMS.NONE
);

export const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Science & Humanities',
  'Administration',
  'Counselling Cell',
  'Campus Operations',
];

export const CASE_CATEGORIES = [
  'Academic Support',
  'Mental Health & Wellbeing',
  'Financial Aid & Scholarships',
  'Hostel & Facilities',
  'Attendance & Leave',
  'Grievance & Conduct',
  'IT & Portal Support',
  'Administrative & Certificates',
];

export const CONFIDENTIAL_CATEGORIES = [
  'Mental Health & Wellbeing',
  'Grievance & Conduct',
];

export const CASE_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const CASE_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Awaiting Student',
  'Escalated',
  'Resolved',
  'Closed',
];

export const PRIORITY_SLA_HOURS = {
  Low: 120,     // 5 days
  Medium: 72,   // 3 days
  High: 24,     // 1 day
  Urgent: 6,    // 6 hours
};
