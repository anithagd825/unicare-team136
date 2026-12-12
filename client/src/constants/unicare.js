export const ROLE_LABELS = {
  student: 'Student',
  faculty: 'Faculty / Staff',
  hod: 'Head of Department (HOD)',
  admin: 'Administration',
  counsellor: 'Student Counsellor',
  principal: 'Principal',
};

export const TEAM_LABELS = {
  academic: 'Academic Support',
  counselling: 'Counselling & Wellbeing',
  administration: 'Administration Office',
  finance: 'Finance & Scholarships',
  facilities: 'Hostel & Facilities',
  it_support: 'IT & Portal Support',
  executive: 'Executive Leadership',
  none: 'None',
};

export const ASSIGNABLE_TEAMS = [
  'academic',
  'counselling',
  'administration',
  'finance',
  'facilities',
  'it_support',
  'executive',
];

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
  {
    name: 'Academic Support',
    team: 'academic',
    confidential: false,
    description: 'Coursework, lab schedules, academic advising, exam queries',
  },
  {
    name: 'Mental Health & Wellbeing',
    team: 'counselling',
    confidential: true,
    description: 'Private counselling, stress, anxiety, or personal wellbeing support',
  },
  {
    name: 'Financial Aid & Scholarships',
    team: 'finance',
    confidential: false,
    description: 'Merit scholarships, fee waivers, education loan documentation',
  },
  {
    name: 'Hostel & Facilities',
    team: 'facilities',
    confidential: false,
    description: 'Hostel rooms, campus maintenance, mess, Wi-Fi & infrastructure',
  },
  {
    name: 'Attendance & Leave',
    team: 'academic',
    confidential: false,
    description: 'Medical condonation, duty leave, attendance corrections',
  },
  {
    name: 'Grievance & Conduct',
    team: 'executive',
    confidential: true,
    description: 'Confidential campus grievance, harassment, or conduct escalation',
  },
  {
    name: 'IT & Portal Support',
    team: 'it_support',
    confidential: false,
    description: 'LMS access, college email, portal login, smart card issues',
  },
  {
    name: 'Administrative & Certificates',
    team: 'administration',
    confidential: false,
    description: 'Bonafide, transcripts, ID cards, official letters & records',
  },
];

export const CASE_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Awaiting Student',
  'Escalated',
  'Resolved',
  'Closed',
];

export const CASE_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const STAFF_ROLES = ['faculty', 'hod', 'admin', 'counsellor', 'principal'];
