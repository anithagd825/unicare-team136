const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Department = require('../models/Department');
const Category = require('../models/Category');
const Case = require('../models/Case');
const RelatedCase = require('../models/RelatedCase');
const CaseAssignment = require('../models/CaseAssignment');
const CaseComment = require('../models/CaseComment');
const CaseHistory = require('../models/CaseHistory');
const Notification = require('../models/Notification');
const FollowUp = require('../models/FollowUp');
const Feedback = require('../models/Feedback');
const FAQ = require('../models/FAQ');
const SystemSetting = require('../models/SystemSetting');
const { Counter } = require('../models/Counter');
const { ROLES, COMMENT_VISIBILITY } = require('../config/constants');

async function seedIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return false;
  await seedDatabase();
  return true;
}

async function seedDatabase() {
  const year = new Date().getFullYear();

  // 1. Departments
  const deptDocs = await Department.insertMany([
    {
      name: 'Academic Affairs',
      code: 'ACAD',
      description: 'Handles academic advising, attendance condonation, timetables, and curriculum support.',
      categoriesHandled: ['Academic Issues', 'Attendance Problems'],
      contactEmail: 'academic.support@unicare.edu',
      slaHours: 48,
      isConfidentialUnit: false,
    },
    {
      name: 'Administration & Finance',
      code: 'ADMIN',
      description: 'Manages tuition fees, scholarships, document verification, and administrative clearances.',
      categoriesHandled: ['Fee and Scholarship Issues', 'Other Issues'],
      contactEmail: 'admin.finance@unicare.edu',
      slaHours: 48,
      isConfidentialUnit: false,
    },
    {
      name: 'Examination Cell',
      code: 'EXAM',
      description: 'Oversees hall tickets, exam registrations, grading queries, and revaluation.',
      categoriesHandled: ['Examination Issues'],
      contactEmail: 'exam.cell@unicare.edu',
      slaHours: 24,
      isConfidentialUnit: false,
    },
    {
      name: 'Hostel & Residential Life',
      code: 'HOSTEL',
      description: 'Coordinates campus accommodation, mess services, and hostel maintenance.',
      categoriesHandled: ['Hostel Issues'],
      contactEmail: 'hostel.office@unicare.edu',
      slaHours: 36,
      isConfidentialUnit: false,
    },
    {
      name: 'Campus Transport',
      code: 'TRANS',
      description: 'Manages university shuttle routes, bus passes, and transport schedules.',
      categoriesHandled: ['Transport Issues'],
      contactEmail: 'transport@unicare.edu',
      slaHours: 36,
      isConfidentialUnit: false,
    },
    {
      name: 'IT & Digital Services',
      code: 'IT',
      description: 'Supports campus Wi-Fi, LMS access, student email, and portal credentials.',
      categoriesHandled: ['Technical Issues'],
      contactEmail: 'it.helpdesk@unicare.edu',
      slaHours: 24,
      isConfidentialUnit: false,
    },
    {
      name: 'Student Counselling & Wellbeing',
      code: 'COUNSEL',
      description: 'Confidential personal support, mental wellbeing counselling, and crisis intervention.',
      categoriesHandled: ['Personal Support', 'Mental Wellbeing Support'],
      contactEmail: 'wellbeing@unicare.edu',
      slaHours: 12,
      isConfidentialUnit: true,
    },
  ]);

  const deptByCode = Object.fromEntries(deptDocs.map((d) => [d.code, d]));

  // 2. Categories
  await Category.insertMany([
    {
      name: 'Academic Issues',
      description: 'Course registration, syllabus, timetable, and faculty mentoring.',
      defaultDepartment: deptByCode.ACAD._id,
      defaultPriority: 'Medium',
      slaHours: 48,
      keywords: ['course', 'timetable', 'syllabus', 'advisor'],
    },
    {
      name: 'Attendance Problems',
      description: 'Medical leave condonation, attendance discrepancies, and shortage review.',
      defaultDepartment: deptByCode.ACAD._id,
      defaultPriority: 'High',
      slaHours: 36,
      keywords: ['attendance', 'medical', 'shortage', 'condonation'],
    },
    {
      name: 'Fee and Scholarship Issues',
      description: 'Tuition installments, scholarship disbursements, and fee receipts.',
      defaultDepartment: deptByCode.ADMIN._id,
      defaultPriority: 'Medium',
      slaHours: 48,
      keywords: ['fee', 'scholarship', 'refund', 'receipt'],
    },
    {
      name: 'Examination Issues',
      description: 'Hall tickets, seating, revaluation, and grade transcripts.',
      defaultDepartment: deptByCode.EXAM._id,
      defaultPriority: 'High',
      slaHours: 24,
      keywords: ['exam', 'hall ticket', 'revaluation', 'marks'],
    },
    {
      name: 'Hostel Issues',
      description: 'Room allocation, maintenance, and residential services.',
      defaultDepartment: deptByCode.HOSTEL._id,
      defaultPriority: 'Medium',
      slaHours: 36,
      keywords: ['hostel', 'room', 'mess', 'warden'],
    },
    {
      name: 'Transport Issues',
      description: 'Bus passes, routes, and campus shuttle timings.',
      defaultDepartment: deptByCode.TRANS._id,
      defaultPriority: 'Medium',
      slaHours: 36,
      keywords: ['bus', 'transport', 'shuttle', 'pass'],
    },
    {
      name: 'Personal Support',
      description: 'Confidential personal or family emergency support.',
      defaultDepartment: deptByCode.COUNSEL._id,
      defaultPriority: 'High',
      slaHours: 12,
      requiresConfidentiality: true,
      keywords: ['personal', 'emergency', 'harassment', 'confidential'],
    },
    {
      name: 'Mental Wellbeing Support',
      description: 'Confidential mental health, stress, and emotional counselling.',
      defaultDepartment: deptByCode.COUNSEL._id,
      defaultPriority: 'High',
      slaHours: 12,
      requiresConfidentiality: true,
      keywords: ['anxiety', 'stress', 'wellbeing', 'mental'],
    },
    {
      name: 'Technical Issues',
      description: 'Campus network, LMS, and digital portal issues.',
      defaultDepartment: deptByCode.IT._id,
      defaultPriority: 'Medium',
      slaHours: 24,
      keywords: ['wifi', 'lms', 'portal', 'login'],
    },
    {
      name: 'Other Issues',
      description: 'General campus inquiries routed via Administration.',
      defaultDepartment: deptByCode.ADMIN._id,
      defaultPriority: 'Low',
      slaHours: 72,
      keywords: ['general', 'other', 'certificate'],
    },
  ]);

  // 3. Users across all 6 roles (synthetic demo accounts)
  const demoPass = await User.hashPassword('Demo@1234');

  const [
    principal,
    hodAcad,
    facultyAcad,
    adminOfficer,
    counsellor,
    studentAarav,
    studentMeera,
    hodExam,
  ] = await User.insertMany([
    {
      name: 'Dr. Kavita Rao',
      email: 'principal@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.PRINCIPAL,
      employeeId: 'EMP-001',
      phone: '+91-90000-00001',
      avatarColor: '#0F2942',
    },
    {
      name: 'Prof. Rajesh Menon',
      email: 'hod.acad@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.HOD,
      department: deptByCode.ACAD._id,
      employeeId: 'EMP-101',
      phone: '+91-90000-00002',
      avatarColor: '#1E3A5F',
    },
    {
      name: 'Dr. Priya Nair',
      email: 'staff.acad@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.FACULTY,
      department: deptByCode.ACAD._id,
      employeeId: 'EMP-102',
      phone: '+91-90000-00003',
      avatarColor: '#059669',
    },
    {
      name: 'Mr. Vikram Desai',
      email: 'admin@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.ADMINISTRATION,
      department: deptByCode.ADMIN._id,
      employeeId: 'EMP-201',
      phone: '+91-90000-00004',
      avatarColor: '#0F766E',
    },
    {
      name: 'Dr. Ananya Sen',
      email: 'counsellor@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.COUNSELLOR,
      department: deptByCode.COUNSEL._id,
      employeeId: 'EMP-301',
      phone: '+91-90000-00005',
      avatarColor: '#4338CA',
    },
    {
      name: 'Aarav Sharma',
      email: 'student@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.STUDENT,
      department: deptByCode.ACAD._id,
      phone: '+91-90000-10001',
      avatarColor: '#0284C7',
    },
    {
      name: 'Meera Krishnan',
      email: 'meera.student@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.STUDENT,
      department: deptByCode.ACAD._id,
      phone: '+91-90000-10002',
      avatarColor: '#059669',
    },
    {
      name: 'Prof. Suresh Iyer',
      email: 'hod.exam@unicare.edu',
      passwordHash: demoPass,
      role: ROLES.HOD,
      department: deptByCode.EXAM._id,
      employeeId: 'EMP-401',
      phone: '+91-90000-00006',
      avatarColor: '#1E3A5F',
    },
  ]);

  // Link HODs to departments
  await Department.findByIdAndUpdate(deptByCode.ACAD._id, { headOfDepartment: hodAcad._id });
  await Department.findByIdAndUpdate(deptByCode.EXAM._id, { headOfDepartment: hodExam._id });

  // 4. Student Profiles
  const [profileAarav, profileMeera] = await StudentProfile.insertMany([
    {
      user: studentAarav._id,
      studentId: `STU-${year}-001`,
      program: 'B.Tech Computer Science & Engineering',
      semester: 6,
      batch: '2024-2028',
      academicDepartment: deptByCode.ACAD._id,
      facultyAdvisor: facultyAcad._id,
      hostelResident: true,
      hostelBlock: 'Block C - Room 312',
      scholarshipStatus: 'Pending Renewal',
      guardianName: 'Ramesh Sharma',
      guardianPhone: '+91-90000-20001',
    },
    {
      user: studentMeera._id,
      studentId: `STU-${year}-002`,
      program: 'B.Sc Data Science',
      semester: 4,
      batch: '2025-2029',
      academicDepartment: deptByCode.ACAD._id,
      facultyAdvisor: facultyAcad._id,
      transportUser: true,
      transportRoute: 'Route 4 - City Center',
      scholarshipStatus: 'Merit Scholarship',
      guardianName: 'Lakshmi Krishnan',
      guardianPhone: '+91-90000-20002',
    },
  ]);

  // 5. Realistic Joined-Up Cases (including cross-department linked cases + 1 confidential case)
  const now = new Date();
  const hoursFromNow = (h) => new Date(now.getTime() + h * 3600000);

  const [case1, case2, case3, case4, case5] = await Case.insertMany([
    {
      caseId: `UC-${year}-0001`,
      student: studentAarav._id,
      studentProfile: profileAarav._id,
      title: 'Medical Attendance Condonation for Semester 6 Labs',
      description:
        'I was hospitalized for 9 days last month due to viral fever and have medical certificates ready. My attendance in Operating Systems Lab dropped to 68%, and I need condonation approval before exam registration closes.',
      category: 'Attendance Problems',
      priority: 'High',
      status: 'Waiting for Another Department',
      primaryDepartment: deptByCode.ACAD._id,
      secondaryDepartments: [deptByCode.EXAM._id, deptByCode.ADMIN._id],
      assignedStaff: facultyAcad._id,
      dueDate: hoursFromNow(18),
      aiMetadata: {
        suggestedCategory: 'Attendance Problems',
        suggestedDepartment: 'Academic Affairs',
        suggestedPriority: 'High',
        keywords: ['attendance', 'medical', 'condonation', 'exam'],
        provider: 'node-rule-engine',
        lastAnalyzedAt: now,
      },
      createdAt: hoursFromNow(-36),
      updatedAt: hoursFromNow(-4),
    },
    {
      caseId: `UC-${year}-0002`,
      student: studentAarav._id,
      studentProfile: profileAarav._id,
      title: 'Semester Fee Hold Due to Pending Scholarship Disbursement',
      description:
        'My Merit-cum-Means scholarship renewal is still pending approval, causing the student portal to show an overdue fee hold. This is also blocking my exam hall ticket clearance.',
      category: 'Fee and Scholarship Issues',
      priority: 'Urgent',
      status: 'In Progress',
      primaryDepartment: deptByCode.ADMIN._id,
      secondaryDepartments: [deptByCode.EXAM._id],
      assignedStaff: adminOfficer._id,
      dueDate: hoursFromNow(10),
      aiMetadata: {
        suggestedCategory: 'Fee and Scholarship Issues',
        suggestedDepartment: 'Administration & Finance',
        suggestedPriority: 'Urgent',
        keywords: ['scholarship', 'fee', 'hall ticket', 'overdue'],
        provider: 'node-rule-engine',
        lastAnalyzedAt: now,
      },
      createdAt: hoursFromNow(-30),
      updatedAt: hoursFromNow(-2),
    },
    {
      caseId: `UC-${year}-0003`,
      student: studentAarav._id,
      studentProfile: profileAarav._id,
      title: 'Confidential Exam Anxiety & Sleep Stress Support',
      description:
        'Feeling overwhelmed managing recovery after illness alongside upcoming mid-semester exams. Requesting confidential session with student counsellor.',
      category: 'Mental Wellbeing Support',
      priority: 'High',
      status: 'Assigned',
      primaryDepartment: deptByCode.COUNSEL._id,
      assignedStaff: counsellor._id,
      isConfidential: true,
      requiresHumanPriorityReview: true,
      dueDate: hoursFromNow(8),
      aiMetadata: {
        suggestedCategory: 'Mental Wellbeing Support',
        suggestedDepartment: 'Student Counselling & Wellbeing',
        suggestedPriority: 'High',
        keywords: ['overwhelmed', 'sleep', 'confidential', 'counsellor'],
        provider: 'node-rule-engine',
        lastAnalyzedAt: now,
      },
      createdAt: hoursFromNow(-20),
      updatedAt: hoursFromNow(-5),
    },
    {
      caseId: `UC-${year}-0004`,
      student: studentMeera._id,
      studentProfile: profileMeera._id,
      title: 'Campus Wi-Fi Authentication Error in Data Science Lab',
      description:
        'My university SSO credentials work on the LMS, but campus Wi-Fi rejects authentication in Block B labs since yesterday morning.',
      category: 'Technical Issues',
      priority: 'Medium',
      status: 'Resolved',
      primaryDepartment: deptByCode.IT._id,
      assignedStaff: facultyAcad._id,
      resolutionDetails: 'Reset RADIUS directory sync for student Meera Krishnan and verified lab Wi-Fi login.',
      resolutionApprovedBy: hodAcad._id,
      resolutionApprovedAt: hoursFromNow(-10),
      resolvedAt: hoursFromNow(-12),
      createdAt: hoursFromNow(-90),
      updatedAt: hoursFromNow(-10),
    },
    {
      caseId: `UC-${year}-0005`,
      student: studentMeera._id,
      studentProfile: profileMeera._id,
      title: 'Bus Pass Renewal Receipt Not Reflected on Portal',
      description:
        'Paid semester transport fee via UPI 3 days ago, transaction succeeded, but Route 4 bus pass status still shows unpaid.',
      category: 'Transport Issues',
      priority: 'High',
      status: 'Escalated',
      primaryDepartment: deptByCode.TRANS._id,
      secondaryDepartments: [deptByCode.ADMIN._id],
      escalatedAt: hoursFromNow(-3),
      escalationReason: 'Exceeded 36-hour SLA while awaiting bank reconciliation from Administration.',
      dueDate: hoursFromNow(-12),
      createdAt: hoursFromNow(-60),
      updatedAt: hoursFromNow(-3),
    },
  ]);

  // Set counters cleanly after seeded cases/students
  await Counter.findByIdAndUpdate(`case_${year}`, { seq: 5 }, { upsert: true });
  await Counter.findByIdAndUpdate(`student_${year}`, { seq: 2 }, { upsert: true });

  // 6. RelatedCases linking Aarav's Attendance & Fee cases across Academic + Administration
  await RelatedCase.create({
    sourceCase: case1._id,
    targetCase: case2._id,
    student: studentAarav._id,
    relationshipType: 'cross_department_dependency',
    note: 'Both attendance condonation and scholarship fee hold affect Semester 6 exam eligibility.',
    createdBy: facultyAcad._id,
  });

  // 7. CaseAssignments (primary + secondary collaboration)
  await CaseAssignment.insertMany([
    {
      case: case1._id,
      department: deptByCode.ACAD._id,
      assignedTo: facultyAcad._id,
      assignedBy: hodAcad._id,
      roleInCase: 'primary',
      status: 'in_progress',
      instructions: 'Verify medical leave dates against OS Lab attendance register.',
    },
    {
      case: case1._id,
      department: deptByCode.EXAM._id,
      assignedTo: hodExam._id,
      assignedBy: facultyAcad._id,
      roleInCase: 'secondary',
      status: 'pending',
      instructions: 'Hold hall-ticket cutoff pending Academic Affairs condonation endorsement.',
    },
    {
      case: case2._id,
      department: deptByCode.ADMIN._id,
      assignedTo: adminOfficer._id,
      assignedBy: adminOfficer._id,
      roleInCase: 'primary',
      status: 'in_progress',
      instructions: 'Verify scholarship disbursement batch and issue provisional fee clearance.',
    },
  ]);

  // 8. CaseComments (public student, internal team, and confidential counsellor)
  await CaseComment.insertMany([
    {
      case: case1._id,
      author: facultyAcad._id,
      authorRole: ROLES.FACULTY,
      department: deptByCode.ACAD._id,
      content: 'Medical certificate dates reviewed (9 days). Coordinating with Administration & Exam Cell on linked fee/hall-ticket clearance.',
      visibility: COMMENT_VISIBILITY.PUBLIC_STUDENT,
    },
    {
      case: case1._id,
      author: facultyAcad._id,
      authorRole: ROLES.FACULTY,
      department: deptByCode.ACAD._id,
      content: 'Internal Note: Student also has linked Case UC-' + year + '-0002 with Administration for fee hold.',
      visibility: COMMENT_VISIBILITY.INTERNAL_TEAM,
    },
    {
      case: case3._id,
      author: counsellor._id,
      authorRole: ROLES.COUNSELLOR,
      department: deptByCode.COUNSEL._id,
      content: 'Private counselling intake note: Scheduled 1-on-1 wellbeing check-in and sleep hygiene plan. Strictly confidential.',
      visibility: COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL,
    },
  ]);

  // 9. CaseHistory
  await CaseHistory.insertMany([
    {
      case: case1._id,
      actor: studentAarav._id,
      actorRole: ROLES.STUDENT,
      department: deptByCode.ACAD._id,
      action: 'Case Submitted',
      newValue: 'Submitted',
      details: 'Submitted attendance condonation request with medical context.',
      visibility: 'all_authorized',
    },
    {
      case: case1._id,
      actor: hodAcad._id,
      actorRole: ROLES.HOD,
      department: deptByCode.ACAD._id,
      action: 'Staff Assigned',
      newValue: 'Dr. Priya Nair',
      details: 'Assigned to Academic Affairs faculty advisor.',
      visibility: 'all_authorized',
    },
    {
      case: case1._id,
      actor: facultyAcad._id,
      actorRole: ROLES.FACULTY,
      department: deptByCode.ACAD._id,
      action: 'Secondary Department Requested',
      newValue: 'Examination Cell',
      details: 'Requested Examination Cell coordination for hall ticket hold.',
      visibility: 'all_authorized',
    },
    {
      case: case2._id,
      actor: studentAarav._id,
      actorRole: ROLES.STUDENT,
      department: deptByCode.ADMIN._id,
      action: 'Case Submitted',
      newValue: 'Submitted',
      details: 'Reported scholarship renewal delay causing fee hold.',
      visibility: 'all_authorized',
    },
    {
      case: case3._id,
      actor: studentAarav._id,
      actorRole: ROLES.STUDENT,
      department: deptByCode.COUNSEL._id,
      action: 'Confidential Case Created',
      newValue: 'Assigned',
      details: 'Routed directly to Student Counselling & Wellbeing.',
      visibility: 'counsellor_only',
    },
  ]);

  // 10. FollowUps
  await FollowUp.insertMany([
    {
      case: case1._id,
      scheduledBy: facultyAcad._id,
      assignedTo: facultyAcad._id,
      student: studentAarav._id,
      scheduledFor: hoursFromNow(24),
      topic: 'Confirm medical certificate upload and condonation sign-off',
      mode: 'portal_response',
      status: 'scheduled',
      isConfidential: false,
    },
    {
      case: case3._id,
      scheduledBy: counsellor._id,
      assignedTo: counsellor._id,
      student: studentAarav._id,
      scheduledFor: hoursFromNow(16),
      topic: 'Confidential wellbeing check-in session',
      mode: 'in_person',
      status: 'scheduled',
      isConfidential: true,
    },
  ]);

  // 11. Feedback on resolved case4
  await Feedback.create({
    case: case4._id,
    student: studentMeera._id,
    rating: 5,
    resolutionSpeedRating: 5,
    staffHelpfulnessRating: 5,
    comments: 'Resolved within a day and Wi-Fi started working immediately.',
    wouldRecommend: true,
  });

  // 12. Notifications
  await Notification.insertMany([
    {
      recipient: studentAarav._id,
      title: `Case ${case1.caseId} Updated`,
      message: 'Dr. Priya Nair reviewed your medical certificate and is coordinating with the Examination Cell.',
      type: 'case_updated',
      relatedCase: case1._id,
      actionUrl: `/cases/${case1._id}`,
    },
    {
      recipient: adminOfficer._id,
      title: `Related Case Alert: ${case1.caseId}`,
      message: 'Academic Affairs linked attendance condonation to your active fee hold case.',
      type: 'related_case_updated',
      relatedCase: case2._id,
      actionUrl: `/cases/${case2._id}`,
    },
    {
      recipient: principal._id,
      title: `Escalation Alert: ${case5.caseId}`,
      message: 'Transport bus pass case exceeded 36-hour SLA and was escalated.',
      type: 'case_escalated',
      relatedCase: case5._id,
      actionUrl: `/cases/${case5._id}`,
    },
  ]);

  // 13. FAQs
  await FAQ.insertMany([
    {
      question: 'How do I apply for medical attendance condonation?',
      answer: 'Submit a new case under "Attendance Problems" with your hospitalization or medical certificate PDF attached. Academic Affairs reviews it and coordinates directly with the Examination Cell.',
      category: 'Attendance Problems',
      department: deptByCode.ACAD._id,
      keywords: ['attendance', 'medical', 'condonation', 'leave'],
    },
    {
      question: 'What if my scholarship disbursement is delaying fee clearance?',
      answer: 'Raise a case under "Fee and Scholarship Issues". Administration & Finance can issue a provisional clearance after verifying your scholarship renewal receipt.',
      category: 'Fee and Scholarship Issues',
      department: deptByCode.ADMIN._id,
      keywords: ['fee', 'scholarship', 'clearance', 'hall ticket'],
    },
    {
      question: 'Are counselling and mental wellbeing requests kept private?',
      answer: 'Yes. Any case under "Personal Support" or "Mental Wellbeing Support" is marked strictly confidential and is only accessible to you and authorized Student Counsellors—never to academic faculty or administration.',
      category: 'Mental Wellbeing Support',
      department: deptByCode.COUNSEL._id,
      keywords: ['confidential', 'privacy', 'counselling', 'mental', 'wellbeing'],
    },
    {
      question: 'How long does it take to resolve a typical case?',
      answer: 'Urgent and examination cases target 24-hour response SLAs; academic, hostel, and fee cases target 36–48 hours. Overdue cases are automatically flagged to HODs.',
      category: 'General',
      keywords: ['sla', 'time', 'how long', 'overdue', 'escalated'],
    },
  ]);

  // 14. System Settings
  await SystemSetting.insertMany([
    { key: 'institution_name', value: 'UniCare University Support Portal', label: 'Institution Name', description: 'Displayed across portal headers and notifications' },
    { key: 'default_sla_hours', value: 48, label: 'Default Case SLA (Hours)', description: 'Standard resolution target window' },
    { key: 'auto_ai_classification', value: true, label: 'Enable Smart AI Classification', description: 'Automatically suggest category, priority, and department on submission' },
    { key: 'strict_counselling_isolation', value: true, label: 'Strict Counselling Isolation', description: 'Enforce strict backend isolation for wellbeing records' },
  ]);

  return true;
}

module.exports = { seedIfEmpty, seedDatabase };
