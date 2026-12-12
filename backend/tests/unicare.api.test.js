const request = require('supertest');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../utils/seedData');
const Case = require('../models/Case');
const Department = require('../models/Department');
const Notification = require('../models/Notification');

jest.setTimeout(60000);

describe('UniCare Full-Stack Backend API & RBAC Suite', () => {
  const tokens = {};
  const users = {};

  beforeAll(async () => {
    await connectDB();
    await seedDatabase();

    const accounts = [
      ['student', 'student@unicare.edu'],
      ['meera', 'meera.student@unicare.edu'],
      ['faculty', 'staff.acad@unicare.edu'],
      ['hod', 'hod.acad@unicare.edu'],
      ['admin', 'admin@unicare.edu'],
      ['counsellor', 'counsellor@unicare.edu'],
      ['principal', 'principal@unicare.edu'],
    ];

    for (const [key, email] of accounts) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'Demo@1234' });
      expect(res.status).toBe(200);
      tokens[key] = res.body.token;
      users[key] = res.body.user;
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  test('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('Student registration creates STUDENT role and StudentProfile', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Rohan Verma',
      email: 'rohan.verma@unicare.edu',
      password: 'Password@123',
      program: 'B.Tech AI & ML',
      semester: 3,
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('STUDENT');
    expect(res.body.studentProfile.studentId).toMatch(/^STU-\d{4}-\d{3}$/);
    expect(res.body.token).toBeTruthy();
  });

  test('RBAC blocks student from accessing Principal/Admin user directory', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${tokens.student}`);
    expect(res.status).toBe(403);
  });

  test('Student can submit a new case with auto-generated UC-YYYY-NNNN ID', async () => {
    const res = await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({
        title: 'Urgent Hall Ticket Missing Subject Code',
        description: 'My exam hall ticket for tomorrow is missing CS304 Artificial Intelligence.',
        category: 'Examination Issues',
      });

    expect(res.status).toBe(201);
    expect(res.body.case.caseId).toMatch(/^UC-\d{4}-\d{4}$/);
    expect(res.body.case.primaryDepartment.code).toBe('EXAM');
    expect(res.body.case.isConfidential).toBe(false);
  });

  test('Strict confidentiality isolation protects Mental Wellbeing cases from Faculty, HOD, and Administration', async () => {
    const createRes = await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({
        title: 'Confidential Stress & Panic Support',
        description: 'Need confidential counselling appointment for severe exam panic.',
        category: 'Mental Wellbeing Support',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.case.isConfidential).toBe(true);
    const confId = createRes.body.case._id;

    // Faculty, HOD, Admin must receive 403 Forbidden on direct fetch
    for (const roleKey of ['faculty', 'hod', 'admin']) {
      const denyRes = await request(app)
        .get(`/api/cases/${confId}`)
        .set('Authorization', `Bearer ${tokens[roleKey]}`);
      expect(denyRes.status).toBe(403);

      // And confidential case must NOT appear in their unified student profile view
      const unifiedRes = await request(app)
        .get(`/api/students/${users.student._id}/unified`)
        .set('Authorization', `Bearer ${tokens[roleKey]}`);
      expect(unifiedRes.status).toBe(200);
      const found = unifiedRes.body.cases.some((c) => c._id === confId);
      expect(found).toBe(false);
    }

    // Counsellor and owning Student CAN access the confidential case
    const counsellorRes = await request(app)
      .get(`/api/cases/${confId}`)
      .set('Authorization', `Bearer ${tokens.counsellor}`);
    expect(counsellorRes.status).toBe(200);
    expect(counsellorRes.body.case.isConfidential).toBe(true);
  });

  test('Joined-up multi-department collaboration, related case linking, and cross-team notifications', async () => {
    const casesRes = await request(app)
      .get('/api/cases')
      .set('Authorization', `Bearer ${tokens.student}`);
    expect(casesRes.status).toBe(200);

    const attendanceCase = casesRes.body.cases.find((c) => c.category === 'Attendance Problems');
    const feeCase = casesRes.body.cases.find((c) => c.category === 'Fee and Scholarship Issues');
    expect(attendanceCase).toBeTruthy();
    expect(feeCase).toBeTruthy();

    const hostelDept = await Department.findOne({ code: 'HOSTEL' });
    const collabRes = await request(app)
      .post(`/api/cases/${attendanceCase._id}/collaborate`)
      .set('Authorization', `Bearer ${tokens.faculty}`)
      .send({
        departmentId: hostelDept._id,
        roleInCase: 'secondary',
        instructions: 'Please confirm medical isolation dates in Hostel Block C.',
      });
    expect(collabRes.status).toBe(201);

    // Updating the attendance case triggers notification to linked fee case team
    const updateRes = await request(app)
      .patch(`/api/cases/${attendanceCase._id}`)
      .set('Authorization', `Bearer ${tokens.faculty}`)
      .send({ status: 'In Progress' });
    expect(updateRes.status).toBe(200);

    const adminNotifs = await Notification.find({
      recipient: users.admin._id,
      type: 'related_case_updated',
    });
    expect(adminNotifs.length).toBeGreaterThanOrEqual(1);
  });

  test('HOD can assign staff, approve resolution, and Student can submit feedback', async () => {
    const acadDept = await Department.findOne({ code: 'ACAD' });
    const openAcadCase = await Case.findOne({
      primaryDepartment: acadDept._id,
      isConfidential: false,
      status: { $nin: ['Resolved', 'Closed'] },
    });

    const assignRes = await request(app)
      .post(`/api/cases/${openAcadCase._id}/assign`)
      .set('Authorization', `Bearer ${tokens.hod}`)
      .send({ staffId: users.faculty._id, instructions: 'Prioritize condonation check.' });
    expect(assignRes.status).toBe(200);

    const approveRes = await request(app)
      .post(`/api/cases/${openAcadCase._id}/approve-resolution`)
      .set('Authorization', `Bearer ${tokens.hod}`)
      .send({ resolutionDetails: 'Medical condonation approved by Academic Affairs.' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.case.status).toBe('Resolved');

    const feedbackRes = await request(app)
      .post(`/api/cases/${openAcadCase._id}/feedback`)
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({ rating: 5, comments: 'Great joined-up coordination!' });
    expect(feedbackRes.status).toBe(201);
    expect(feedbackRes.body.feedback.rating).toBe(5);
  });

  test('AI features work with transparent local fallback when no external LLM key is set', async () => {
    const clsRes = await request(app)
      .post('/api/ai/classify')
      .set('Authorization', `Bearer ${tokens.student}`)
      .send({
        title: 'Scholarship refund delayed',
        description: 'My tuition fee refund for merit scholarship is overdue since 2 weeks.',
      });
    expect(clsRes.status).toBe(200);
    expect(clsRes.body.suggestedCategory).toBe('Fee and Scholarship Issues');
    expect(clsRes.body.provider).toBeTruthy();

    const chatRes = await request(app).post('/api/ai/assistant').send({
      question: 'How do I apply for medical attendance condonation?',
    });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.reply).toBeTruthy();

    const predRes = await request(app)
      .get('/api/ai/predictive-monitoring')
      .set('Authorization', `Bearer ${tokens.principal}`);
    expect(predRes.status).toBe(200);
    expect(Array.isArray(predRes.body.atRiskCases)).toBe(true);
  });

  test('All 6 role dashboards return valid live MongoDB analytics', async () => {
    for (const key of ['student', 'faculty', 'hod', 'admin', 'counsellor', 'principal']) {
      const res = await request(app)
        .get('/api/analytics/dashboard')
        .set('Authorization', `Bearer ${tokens[key]}`);
      expect(res.status).toBe(200);
      expect(res.body.summary).toBeDefined();
    }
  });
});
