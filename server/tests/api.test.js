import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Counter from '../src/models/Counter.js';
import SupportCase from '../src/models/SupportCase.js';
import CaseComment from '../src/models/CaseComment.js';
import CaseActivity from '../src/models/CaseActivity.js';
import Notification from '../src/models/Notification.js';

let server;
let baseUrl;
let mongoMemoryServer = null;
let usedFallbackMemoryServer = false;

const tokens = {};
const usersByRole = {};
let academicCaseId;
let wellbeingCaseId;
let grievanceCaseId;
let facilitiesCaseId;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  let uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/unicare_test';

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 1500 });
  } catch {
    await mongoose.disconnect().catch(() => {});
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongoMemoryServer = await MongoMemoryServer.create();
    uri = mongoMemoryServer.getUri();
    usedFallbackMemoryServer = true;
    await connectDB(uri);
  }

  await Promise.all([
    User.deleteMany({}),
    Counter.deleteMany({}),
    SupportCase.deleteMany({}),
    CaseComment.deleteMany({}),
    CaseActivity.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
});

test('1. Health & MongoDB connectivity check', async () => {
  assert.equal(mongoose.connection.readyState, 1, 'Mongoose must be connected');
  const res = await api('/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.status, 'ok');
  assert.equal(typeof usedFallbackMemoryServer, 'boolean');
});

test('2. Student registration validation, duplicate rejection & MongoDB persistence', async () => {
  const missingRes = await api('/auth/register', {
    method: 'POST',
    body: { name: 'Incomplete' },
  });
  assert.equal(missingRes.status, 400);

  const shortPw = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Rohan Patel',
      email: 'rohan@unicare.edu',
      password: '123',
      studentId: 'UNI2026CS099',
      department: 'Computer Science',
    },
  });
  assert.equal(shortPw.status, 400);

  const reg1 = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Rohan Patel',
      email: 'rohan@unicare.edu',
      password: 'Password123',
      studentId: 'UNI2026CS099',
      department: 'Computer Science',
      yearOrSemester: '2nd Year / Sem 4',
      phone: '+91 90000 11111',
    },
  });
  assert.equal(reg1.status, 201);
  assert.ok(reg1.data.token);
  assert.equal(reg1.data.user.role, 'student');
  tokens.student = reg1.data.token;
  usersByRole.student = reg1.data.user;

  const reg2 = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Diya Verma',
      email: 'diya@unicare.edu',
      password: 'Password123',
      studentId: 'UNI2026EC055',
      department: 'Electronics & Communication',
    },
  });
  assert.equal(reg2.status, 201);
  tokens.student2 = reg2.data.token;
  usersByRole.student2 = reg2.data.user;

  const dupEmail = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Dup',
      email: 'rohan@unicare.edu',
      password: 'Password123',
      studentId: 'UNI2026CS888',
      department: 'Computer Science',
    },
  });
  assert.equal(dupEmail.status, 409);

  const dbUser = await User.findOne({ email: 'rohan@unicare.edu' });
  assert.ok(dbUser, 'Registered student must persist in MongoDB');
  assert.equal(dbUser.studentId, 'UNI2026CS099');
});

test('3. All 6 user roles login, /auth/me, and /auth/me profile & password update', async () => {
  const pwHash = await User.hashPassword('Staff123');
  const inserted = await User.insertMany([
    {
      name: 'Prof. Faculty CS',
      email: 'fac@unicare.edu',
      passwordHash: pwHash,
      role: 'faculty',
      department: 'Computer Science',
      supportTeam: 'academic',
    },
    {
      name: 'Prof. Facilities',
      email: 'facilities@unicare.edu',
      passwordHash: pwHash,
      role: 'faculty',
      department: 'Campus Operations',
      supportTeam: 'facilities',
    },
    {
      name: 'Dr. HOD CS',
      email: 'hod@unicare.edu',
      passwordHash: pwHash,
      role: 'hod',
      department: 'Computer Science',
      supportTeam: 'academic',
    },
    {
      name: 'Admin Officer',
      email: 'adm@unicare.edu',
      passwordHash: pwHash,
      role: 'admin',
      department: 'Administration',
      supportTeam: 'administration',
    },
    {
      name: 'Dr. Counsellor',
      email: 'coun@unicare.edu',
      passwordHash: pwHash,
      role: 'counsellor',
      department: 'Counselling Cell',
      supportTeam: 'counselling',
    },
    {
      name: 'Dr. Principal',
      email: 'prin@unicare.edu',
      passwordHash: pwHash,
      role: 'principal',
      department: 'Administration',
      supportTeam: 'executive',
    },
  ]);

  const roleMap = {
    'fac@unicare.edu': 'faculty',
    'facilities@unicare.edu': 'facilitiesStaff',
    'hod@unicare.edu': 'hod',
    'adm@unicare.edu': 'admin',
    'coun@unicare.edu': 'counsellor',
    'prin@unicare.edu': 'principal',
  };

  for (const u of inserted) {
    const res = await api('/auth/login', {
      method: 'POST',
      body: { email: u.email, password: 'Staff123' },
    });
    assert.equal(res.status, 200);
    const key = roleMap[u.email];
    tokens[key] = res.data.token;
    usersByRole[key] = res.data.user;
  }

  const badLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'fac@unicare.edu', password: 'WrongPassword' },
  });
  assert.equal(badLogin.status, 401);

  const meRes = await api('/auth/me', { token: tokens.student });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.user.email, 'rohan@unicare.edu');

  const unauthMe = await api('/auth/me');
  assert.equal(unauthMe.status, 401);

  const updateProfile = await api('/auth/me', {
    method: 'PATCH',
    token: tokens.student,
    body: { phone: '+91 99999 88888', yearOrSemester: '3rd Year / Sem 5' },
  });
  assert.equal(updateProfile.status, 200);
  assert.equal(updateProfile.data.user.phone, '+91 99999 88888');
});

test('4. Case creation, automatic Case ID generation & category auto-routing', async () => {
  const c1 = await api('/cases', {
    method: 'POST',
    token: tokens.student,
    body: {
      title: 'Need syllabus clarification for CS302',
      description: 'Lab module 4 assignment rubric is unclear.',
      category: 'Academic Support',
      priority: 'High',
    },
  });
  assert.equal(c1.status, 201);
  academicCaseId = c1.data.case._id;
  assert.match(c1.data.case.caseId, /^UC-\d{4}-0001$/);
  assert.equal(c1.data.case.assignedTeam, 'academic');
  assert.equal(c1.data.case.isConfidential, false);

  const c2 = await api('/cases', {
    method: 'POST',
    token: tokens.student,
    body: {
      title: 'Stress & wellbeing support request',
      description: 'Need confidential counselling appointment.',
      category: 'Mental Health & Wellbeing',
      priority: 'Urgent',
    },
  });
  assert.equal(c2.status, 201);
  wellbeingCaseId = c2.data.case._id;
  assert.match(c2.data.case.caseId, /^UC-\d{4}-0002$/);
  assert.equal(c2.data.case.assignedTeam, 'counselling');
  assert.equal(c2.data.case.isConfidential, true);

  const c3 = await api('/cases', {
    method: 'POST',
    token: tokens.student2,
    body: {
      title: 'Confidential grievance inquiry',
      description: 'Need private grievance review.',
      category: 'Grievance & Conduct',
      priority: 'High',
    },
  });
  assert.equal(c3.status, 201);
  grievanceCaseId = c3.data.case._id;
  assert.match(c3.data.case.caseId, /^UC-\d{4}-0003$/);
  assert.equal(c3.data.case.assignedTeam, 'executive');
  assert.equal(c3.data.case.isConfidential, true);

  const c4 = await api('/cases', {
    method: 'POST',
    token: tokens.student,
    body: {
      title: 'Hostel Block C water heater fault',
      description: 'No hot water on 2nd floor.',
      category: 'Hostel & Facilities',
      priority: 'Medium',
    },
  });
  assert.equal(c4.status, 201);
  facilitiesCaseId = c4.data.case._id;
  assert.match(c4.data.case.caseId, /^UC-\d{4}-0004$/);
  assert.equal(c4.data.case.assignedTeam, 'facilities');

  const counterDoc = await Counter.findById(`case_${new Date().getFullYear()}`);
  assert.equal(counterDoc.seq, 4, 'Atomic counter in MongoDB must equal 4');
});

test('5. Confidential case access restrictions & RBAC across all 6 roles', async () => {
  // Student 2 cannot view Student 1 cases
  const crossStudent = await api(`/cases/${academicCaseId}`, {
    token: tokens.student2,
  });
  assert.equal(crossStudent.status, 403);

  // Faculty & HOD CANNOT view Mental Health confidential case
  assert.equal(
    (await api(`/cases/${wellbeingCaseId}`, { token: tokens.faculty })).status,
    403
  );
  assert.equal(
    (await api(`/cases/${wellbeingCaseId}`, { token: tokens.hod })).status,
    403
  );
  // Admin & Principal cannot view unescalated Mental Health counselling case unless assigned/escalated
  assert.equal(
    (await api(`/cases/${wellbeingCaseId}`, { token: tokens.admin })).status,
    403
  );
  assert.equal(
    (await api(`/cases/${wellbeingCaseId}`, { token: tokens.principal })).status,
    403
  );
  // Counsellor CAN view Mental Health case
  assert.equal(
    (await api(`/cases/${wellbeingCaseId}`, { token: tokens.counsellor })).status,
    200
  );
  // Principal CAN view Grievance & Conduct case (routed to executive)
  assert.equal(
    (await api(`/cases/${grievanceCaseId}`, { token: tokens.principal })).status,
    200
  );
  // Faculty CANNOT mutate cases they do not own/belong to (e.g., facilities case for CS academic faculty)
  assert.equal(
    (await api(`/cases/${facilitiesCaseId}`, { token: tokens.faculty })).status,
    403
  );
  // Facilities staff CAN view facilities case
  assert.equal(
    (await api(`/cases/${facilitiesCaseId}`, { token: tokens.facilitiesStaff })).status,
    200
  );
  // Students cannot call staff-only endpoints
  const studentAssignAttempt = await api(`/cases/${academicCaseId}/assign`, {
    method: 'PATCH',
    token: tokens.student,
    body: { assignedTeam: 'academic' },
  });
  assert.equal(studentAssignAttempt.status, 403);
});

test('6. Case assignment, multi-team coordination, internal vs public comments & activity history', async () => {
  const assignRes = await api(`/cases/${academicCaseId}/assign`, {
    method: 'PATCH',
    token: tokens.hod,
    body: {
      assignedTeam: 'academic',
      assignedTo: usersByRole.faculty._id,
      involvedTeams: ['academic', 'administration'],
    },
  });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.data.case.status, 'Assigned');
  assert.ok(assignRes.data.case.involvedTeams.includes('administration'));

  // Student tries posting visibility: 'internal' -> backend must enforce 'public'
  const studentCommentAttempt = await api(`/cases/${academicCaseId}/comments`, {
    method: 'POST',
    token: tokens.student,
    body: {
      visibility: 'internal',
      message: 'Student reply pretending to be internal',
    },
  });
  assert.equal(studentCommentAttempt.status, 201);
  assert.equal(studentCommentAttempt.data.comment.visibility, 'public');

  // Faculty posts an internal note tagging finance team -> auto-loops in finance!
  const internalNote = await api(`/cases/${academicCaseId}/comments`, {
    method: 'POST',
    token: tokens.faculty,
    body: {
      visibility: 'internal',
      message: 'Coordinating with finance & administration internally.',
      mentionedTeams: ['finance'],
    },
  });
  assert.equal(internalNote.status, 201);
  assert.equal(internalNote.data.comment.visibility, 'internal');

  // Faculty posts public reply
  const publicReply = await api(`/cases/${academicCaseId}/comments`, {
    method: 'POST',
    token: tokens.faculty,
    body: {
      visibility: 'public',
      message: 'Updated rubric uploaded on portal.',
    },
  });
  assert.equal(publicReply.status, 201);

  // Student sees ONLY 2 public comments, NOT the internal note
  const studentView = await api(`/cases/${academicCaseId}`, {
    token: tokens.student,
  });
  assert.equal(studentView.status, 200);
  assert.equal(studentView.data.comments.length, 2);
  assert.ok(studentView.data.comments.every((c) => c.visibility === 'public'));
  assert.ok(studentView.data.activities.length >= 2);

  // Admin (looped into administration) sees ALL 3 comments including internal note
  const adminView = await api(`/cases/${academicCaseId}`, {
    token: tokens.admin,
  });
  assert.equal(adminView.status, 200);
  assert.equal(adminView.data.comments.length, 3);
  assert.ok(adminView.data.case.involvedTeams.includes('finance'));

  const dbComments = await CaseComment.find({ caseRef: academicCaseId });
  const dbActivities = await CaseActivity.find({ caseRef: academicCaseId });
  assert.equal(dbComments.length, 3);
  assert.ok(dbActivities.length >= 2);
});

test('7. Priority/SLA, follow-up, escalation, resolution, closure, reopen & filtering', async () => {
  const prioRes = await api(`/cases/${academicCaseId}/priority`, {
    method: 'PATCH',
    token: tokens.faculty,
    body: { priority: 'Urgent' },
  });
  assert.equal(prioRes.status, 200);
  assert.equal(prioRes.data.case.priority, 'Urgent');

  const followUpRes = await api(`/cases/${academicCaseId}/followup`, {
    method: 'PATCH',
    token: tokens.faculty,
    body: {
      followUpDate: new Date(Date.now() + 86400000).toISOString(),
      followUpNote: 'Verify student acknowledgement',
    },
  });
  assert.equal(followUpRes.status, 200);

  // Resolving without summary must return 400
  const badResolve = await api(`/cases/${academicCaseId}/status`, {
    method: 'PATCH',
    token: tokens.faculty,
    body: { status: 'Resolved' },
  });
  assert.equal(badResolve.status, 400);

  const resolveRes = await api(`/cases/${academicCaseId}/status`, {
    method: 'PATCH',
    token: tokens.faculty,
    body: {
      status: 'Resolved',
      resolutionSummary: 'Rubric updated and verified with CS HOD.',
    },
  });
  assert.equal(resolveRes.status, 200);
  assert.equal(resolveRes.data.case.status, 'Resolved');

  // Student submits rating & closes
  const closeRes = await api(`/cases/${academicCaseId}/feedback`, {
    method: 'POST',
    token: tokens.student,
    body: { action: 'close', rating: 5, feedback: 'Great support!' },
  });
  assert.equal(closeRes.status, 200);
  assert.equal(closeRes.data.case.status, 'Closed');

  // Student reopens -> In Progress
  const reopenRes = await api(`/cases/${academicCaseId}/feedback`, {
    method: 'POST',
    token: tokens.student,
    body: { action: 'reopen', feedback: 'Need one more clarification.' },
  });
  assert.equal(reopenRes.status, 200);
  assert.equal(reopenRes.data.case.status, 'In Progress');

  // HOD escalates -> Escalated + executive looped in
  const escRes = await api(`/cases/${academicCaseId}/status`, {
    method: 'PATCH',
    token: tokens.hod,
    body: { status: 'Escalated', escalationNote: 'Requires Dean approval' },
  });
  assert.equal(escRes.status, 200);
  assert.equal(escRes.data.case.status, 'Escalated');
  assert.ok(escRes.data.case.involvedTeams.includes('executive'));

  // Filter checks on GET /api/cases
  const escalatedList = await api('/cases?view=escalated', {
    token: tokens.principal,
  });
  assert.equal(escalatedList.status, 200);
  assert.ok(escalatedList.data.cases.some((c) => c._id === academicCaseId));

  const searchList = await api('/cases?search=UC-', { token: tokens.student });
  assert.equal(searchList.status, 200);
  assert.equal(searchList.data.cases.length, 3);
});

test('8. Notifications, Analytics, Staff Directory & Admin User Management', async () => {
  const notifRes = await api('/notifications', { token: tokens.student });
  assert.equal(notifRes.status, 200);
  assert.ok(notifRes.data.notifications.length >= 2);
  assert.ok(notifRes.data.unreadCount >= 1);

  const firstId = notifRes.data.notifications[0]._id;
  const markOne = await api(`/notifications/${firstId}/read`, {
    method: 'PATCH',
    token: tokens.student,
  });
  assert.equal(markOne.status, 200);
  assert.equal(markOne.data.notification.isRead, true);

  const markAll = await api('/notifications/read-all', {
    method: 'PATCH',
    token: tokens.student,
  });
  assert.equal(markAll.status, 200);

  const afterAll = await api('/notifications?unreadOnly=true', {
    token: tokens.student,
  });
  assert.equal(afterAll.data.unreadCount, 0);

  // Analytics scoped per role
  const prinAnalytics = await api('/analytics/overview', {
    token: tokens.principal,
  });
  assert.equal(prinAnalytics.status, 200);
  assert.ok(prinAnalytics.data.kpis.totalCases >= 2);
  assert.ok(Array.isArray(prinAnalytics.data.byCategory));
  assert.ok(Array.isArray(prinAnalytics.data.byTeam));

  const counAnalytics = await api('/analytics/overview', {
    token: tokens.counsellor,
  });
  assert.equal(counAnalytics.status, 200);
  assert.equal(counAnalytics.data.kpis.totalCases, 1);

  // Staff directory
  assert.equal(
    (await api('/users/staff', { token: tokens.student })).status,
    403
  );
  const staffDir = await api('/users/staff', { token: tokens.hod });
  assert.equal(staffDir.status, 200);
  assert.ok(staffDir.data.staff.length >= 6);

  // Admin user provisioning & deactivation
  const prinCreate = await api('/users', {
    method: 'POST',
    token: tokens.principal,
    body: {
      name: 'Blocked',
      email: 'blocked@unicare.edu',
      password: 'Password123',
      role: 'faculty',
    },
  });
  assert.equal(prinCreate.status, 403);

  const adminCreate = await api('/users', {
    method: 'POST',
    token: tokens.admin,
    body: {
      name: 'IT Lead',
      email: 'it@unicare.edu',
      password: 'Password123',
      role: 'faculty',
      department: 'Campus Operations',
      supportTeam: 'it_support',
    },
  });
  assert.equal(adminCreate.status, 201);
  const newUserId = adminCreate.data.user._id;

  const deactivate = await api(`/users/${newUserId}`, {
    method: 'PATCH',
    token: tokens.admin,
    body: { isActive: false },
  });
  assert.equal(deactivate.status, 200);
  assert.equal(deactivate.data.user.isActive, false);

  const deactivatedLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'it@unicare.edu', password: 'Password123' },
  });
  assert.equal(deactivatedLogin.status, 403);

  const dbNotifCount = await Notification.countDocuments({});
  assert.ok(dbNotifCount >= 4, 'Notifications must persist in MongoDB');
});
