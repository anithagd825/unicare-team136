import {
  CONFIDENTIAL_CATEGORIES,
  PRIORITY_SLA_HOURS,
  SUPPORT_TEAMS,
} from '../config/constants.js';

const CATEGORY_TEAM_MAP = {
  'Academic Support': SUPPORT_TEAMS.ACADEMIC,
  'Mental Health & Wellbeing': SUPPORT_TEAMS.COUNSELLING,
  'Financial Aid & Scholarships': SUPPORT_TEAMS.FINANCE,
  'Hostel & Facilities': SUPPORT_TEAMS.FACILITIES,
  'Attendance & Leave': SUPPORT_TEAMS.ACADEMIC,
  'Grievance & Conduct': SUPPORT_TEAMS.EXECUTIVE,
  'IT & Portal Support': SUPPORT_TEAMS.IT_SUPPORT,
  'Administrative & Certificates': SUPPORT_TEAMS.ADMINISTRATION,
};

export function getDefaultTeamForCategory(category) {
  return CATEGORY_TEAM_MAP[category] || SUPPORT_TEAMS.ADMINISTRATION;
}

export function isCategoryConfidential(category) {
  return CONFIDENTIAL_CATEGORIES.includes(category);
}

export function calculateSlaDueDate(priority, fromDate = new Date()) {
  const hours = PRIORITY_SLA_HOURS[priority] || PRIORITY_SLA_HOURS.Medium;
  return new Date(fromDate.getTime() + hours * 60 * 60 * 1000);
}
