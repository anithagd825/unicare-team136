const ROLES = {
  STUDENT: 'STUDENT',
  FACULTY: 'FACULTY',
  HOD: 'HOD',
  ADMINISTRATION: 'ADMINISTRATION',
  COUNSELLOR: 'COUNSELLOR',
  PRINCIPAL: 'PRINCIPAL',
};

const ALL_STAFF_ROLES = [
  ROLES.FACULTY,
  ROLES.HOD,
  ROLES.ADMINISTRATION,
  ROLES.COUNSELLOR,
  ROLES.PRINCIPAL,
];

const CASE_STATUSES = [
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

const OPEN_CASE_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Waiting for Student',
  'Waiting for Another Department',
  'Escalated',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const CATEGORIES = [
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

const CONFIDENTIAL_CATEGORIES = [
  'Personal Support',
  'Mental Wellbeing Support',
];

const COMMENT_VISIBILITY = {
  PUBLIC_STUDENT: 'public_student',
  INTERNAL_TEAM: 'internal_team',
  COUNSELLOR_CONFIDENTIAL: 'counsellor_confidential',
};

const ALLOWED_UPLOAD_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

module.exports = {
  ROLES,
  ALL_STAFF_ROLES,
  CASE_STATUSES,
  OPEN_CASE_STATUSES,
  PRIORITIES,
  CATEGORIES,
  CONFIDENTIAL_CATEGORIES,
  COMMENT_VISIBILITY,
  ALLOWED_UPLOAD_MIMES,
  MAX_UPLOAD_BYTES,
};
