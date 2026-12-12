import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Counter from '../models/Counter.js';
import SupportCase from '../models/SupportCase.js';
import CaseComment from '../models/CaseComment.js';
import CaseActivity from '../models/CaseActivity.js';
import Notification from '../models/Notification.js';
import { generateCaseId } from '../utils/generateCaseId.js';
import { calculateSlaDueDate } from '../utils/routingRules.js';

dotenv.config();

async function seed() {
  await connectDB();
  console.log('[Seed] Connected to MongoDB');

  await Promise.all([
    User.deleteMany({}),
    Counter.deleteMany({}),
    SupportCase.deleteMany({}),
    CaseComment.deleteMany({}),
    CaseActivity.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const passwordHash = await User.hashPassword('Unicare@123');

  const users = await User.insertMany([
    {
      name: 'Aarav Sharma',
      email: 'student@unicare.edu',
      passwordHash,
      role: 'student',
      department: 'Computer Science',
      supportTeam: 'none',
      studentId: 'UNI2026CS042',
      yearOrSemester: '3rd Year / Sem 6',
      phone: '+91 98765 43210',
    },
    {
      name: 'Meera Nair',
      email: 'meera.student@unicare.edu',
      passwordHash,
      role: 'student',
      department: 'Electronics & Communication',
      supportTeam: 'none',
      studentId: 'UNI2026EC019',
      yearOrSemester: '2nd Year / Sem 4',
      phone: '+91 98765 43211',
    },
    {
      name: 'Prof. Rajesh Kulkarni',
      email: 'faculty@unicare.edu',
      passwordHash,
      role: 'faculty',
      department: 'Computer Science',
      supportTeam: 'academic',
      phone: '+91 98111 22334',
    },
    {
      name: 'Dr. Kavitha Menon',
      email: 'hod@unicare.edu',
      passwordHash,
      role: 'hod',
      department: 'Computer Science',
      supportTeam: 'academic',
      phone: '+91 98111 33445',
    },
    {
      name: 'Vikram Deshmukh',
      email: 'admin@unicare.edu',
      passwordHash,
      role: 'admin',
      department: 'Administration',
      supportTeam: 'administration',
      phone: '+91 98111 44556',
    },
    {
      name: 'Dr. Ananya Rao',
      email: 'counsellor@unicare.edu',
      passwordHash,
      role: 'counsellor',
      department: 'Counselling Cell',
      supportTeam: 'counselling',
      phone: '+91 98111 55667',
    },
    {
      name: 'Dr. S. Venkataraman',
      email: 'principal@unicare.edu',
      passwordHash,
      role: 'principal',
      department: 'Administration',
      supportTeam: 'executive',
      phone: '+91 98111 66778',
    },
    {
      name: 'Priya Krishnan',
      email: 'finance@unicare.edu',
      passwordHash,
      role: 'faculty',
      department: 'Administration',
      supportTeam: 'finance',
      phone: '+91 98111 77889',
    },
    {
      name: 'Suresh Verma',
      email: 'facilities@unicare.edu',
      passwordHash,
      role: 'faculty',
      department: 'Campus Operations',
      supportTeam: 'facilities',
      phone: '+91 98111 88990',
    },
  ]);

  const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
  const student1 = byEmail['student@unicare.edu'];
  const student2 = byEmail['meera.student@unicare.edu'];
  const faculty = byEmail['faculty@unicare.edu'];
  const hod = byEmail['hod@unicare.edu'];
  const admin = byEmail['admin@unicare.edu'];
  const counsellor = byEmail['counsellor@unicare.edu'];
  const principal = byEmail['principal@unicare.edu'];
  const financeStaff = byEmail['finance@unicare.edu'];
  const facilitiesStaff = byEmail['facilities@unicare.edu'];

  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // Case 1: Academic Support (In Progress, joined-up academic + finance)
  const caseId1 = await generateCaseId();
  const c1 = await SupportCase.create({
    caseId: caseId1,
    student: student1._id,
    createdBy: student1._id,
    department: 'Computer Science',
    title: 'Lab attendance adjustment & merit scholarship verification',
    description:
      'I represented the college at the Smart India Hackathon last week and need my CS-304 lab attendance updated so my merit scholarship renewal is not held up.',
    category: 'Academic Support',
    priority: 'High',
    status: 'In Progress',
    assignedTeam: 'academic',
    assignedTo: faculty._id,
    involvedTeams: ['academic', 'finance'],
    isConfidential: false,
    followUpDate: daysFromNow(2),
    followUpNote: 'Verify hackathon participation certificate with Finance cell',
    slaDueDate: calculateSlaDueDate('High', daysAgo(1)),
    createdAt: daysAgo(1),
  });

  await CaseActivity.insertMany([
    {
      caseRef: c1._id,
      actor: student1._id,
      actionType: 'CASE_CREATED',
      summary: `Case ${caseId1} raised under "Academic Support" and routed to academic team`,
      createdAt: daysAgo(1),
    },
    {
      caseRef: c1._id,
      actor: hod._id,
      actionType: 'ASSIGNED',
      summary: `Case assigned to ${faculty.name}; collaborating teams updated (academic, finance)`,
      createdAt: daysAgo(1),
    },
  ]);

  await CaseComment.insertMany([
    {
      caseRef: c1._id,
      author: faculty._id,
      authorRole: faculty.role,
      visibility: 'public',
      message:
        'Hi Aarav, I have verified your hackathon duty leave. Looping in the scholarship desk to ensure your renewal clears on time.',
    },
    {
      caseRef: c1._id,
      author: faculty._id,
      authorRole: faculty.role,
      visibility: 'internal',
      message:
        '@finance Please hold scholarship deduction flag for UNI2026CS042 — duty leave approval signed by CS HOD.',
      mentionedTeams: ['finance'],
    },
  ]);

  // Case 2: Confidential Mental Health & Wellbeing (Counsellor only)
  const caseId2 = await generateCaseId();
  const c2 = await SupportCase.create({
    caseId: caseId2,
    student: student2._id,
    createdBy: student2._id,
    department: 'Electronics & Communication',
    title: 'Requesting confidential exam anxiety counselling session',
    description:
      'Experiencing severe stress and sleep difficulty ahead of mid-semester practical examinations. Would like to schedule a private session.',
    category: 'Mental Health & Wellbeing',
    priority: 'Urgent',
    status: 'Assigned',
    assignedTeam: 'counselling',
    assignedTo: counsellor._id,
    involvedTeams: ['counselling'],
    isConfidential: true,
    followUpDate: daysFromNow(1),
    followUpNote: 'First 1-on-1 wellness check-in at 2:30 PM',
    slaDueDate: calculateSlaDueDate('Urgent', now),
  });

  await CaseActivity.create({
    caseRef: c2._id,
    actor: student2._id,
    actionType: 'CASE_CREATED',
    summary: `Case ${caseId2} raised under "Mental Health & Wellbeing" and routed to counselling team`,
  });

  await CaseComment.insertMany([
    {
      caseRef: c2._id,
      author: counsellor._id,
      authorRole: counsellor.role,
      visibility: 'public',
      message:
        'Thank you for reaching out, Meera. I have reserved a private slot tomorrow at 2:30 PM in Counselling Room B. Everything discussed remains strictly confidential.',
    },
    {
      caseRef: c2._id,
      author: counsellor._id,
      authorRole: counsellor.role,
      visibility: 'internal',
      message:
        'High-priority wellbeing intake scheduled. Will assess if temporary academic deadline flexibility is needed after session.',
    },
  ]);

  // Case 3: Hostel & Facilities (Open, unassigned)
  const caseId3 = await generateCaseId();
  const c3 = await SupportCase.create({
    caseId: caseId3,
    student: student1._id,
    createdBy: student1._id,
    department: 'Computer Science',
    title: 'Block B Hostel 3rd floor Wi-Fi router downtime',
    description:
      'The access point near rooms 310-322 has been dropping connections every 15 minutes since yesterday evening.',
    category: 'Hostel & Facilities',
    priority: 'Medium',
    status: 'Open',
    assignedTeam: 'facilities',
    involvedTeams: ['facilities', 'it_support'],
    isConfidential: false,
    slaDueDate: calculateSlaDueDate('Medium', now),
  });

  await CaseActivity.create({
    caseRef: c3._id,
    actor: student1._id,
    actionType: 'CASE_CREATED',
    summary: `Case ${caseId3} raised under "Hostel & Facilities" and routed to facilities team`,
  });

  // Case 4: Escalated Attendance & Leave case
  const caseId4 = await generateCaseId();
  const c4 = await SupportCase.create({
    caseId: caseId4,
    student: student2._id,
    createdBy: student2._id,
    department: 'Electronics & Communication',
    title: 'Medical condonation review for hospitalized 2 weeks',
    description:
      'Submitted discharge summary and medical certificate for dengue recovery. Seeking condonation approval before hall ticket generation.',
    category: 'Attendance & Leave',
    priority: 'High',
    status: 'Escalated',
    assignedTeam: 'academic',
    assignedTo: admin._id,
    involvedTeams: ['academic', 'administration', 'executive'],
    isConfidential: false,
    slaDueDate: calculateSlaDueDate('High', daysAgo(2)),
    createdAt: daysAgo(2),
  });

  await CaseActivity.insertMany([
    {
      caseRef: c4._id,
      actor: student2._id,
      actionType: 'CASE_CREATED',
      summary: `Case ${caseId4} raised under "Attendance & Leave" and routed to academic team`,
      createdAt: daysAgo(2),
    },
    {
      caseRef: c4._id,
      actor: admin._id,
      actionType: 'ESCALATED',
      summary: 'Case escalated from "In Progress": Requires Principal medical condonation waiver',
      createdAt: daysAgo(1),
    },
  ]);

  // Case 5: Resolved & Closed Administrative Certificate case
  const caseId5 = await generateCaseId();
  const c5 = await SupportCase.create({
    caseId: caseId5,
    student: student1._id,
    createdBy: student1._id,
    department: 'Computer Science',
    title: 'Bonafide certificate for summer internship visa',
    description:
      'Need an official stamped bonafide certificate with CGPA verification for my international research internship.',
    category: 'Administrative & Certificates',
    priority: 'Low',
    status: 'Closed',
    assignedTeam: 'administration',
    assignedTo: admin._id,
    involvedTeams: ['administration'],
    isConfidential: false,
    resolutionSummary:
      'Digitally signed and stamped bonafide certificate issued and collected from Admin Counter 2.',
    resolvedBy: admin._id,
    resolvedAt: daysAgo(2),
    closedAt: daysAgo(1),
    studentRating: 5,
    studentFeedback: 'Super fast turnaround, thank you!',
    slaDueDate: calculateSlaDueDate('Low', daysAgo(4)),
    createdAt: daysAgo(4),
  });

  await CaseActivity.insertMany([
    {
      caseRef: c5._id,
      actor: student1._id,
      actionType: 'CASE_CREATED',
      summary: `Case ${caseId5} raised under "Administrative & Certificates" and routed to administration team`,
      createdAt: daysAgo(4),
    },
    {
      caseRef: c5._id,
      actor: admin._id,
      actionType: 'RESOLVED',
      summary: `Case marked Resolved by ${admin.name}`,
      createdAt: daysAgo(2),
    },
    {
      caseRef: c5._id,
      actor: student1._id,
      actionType: 'CLOSED',
      summary: 'Student confirmed resolution and closed the case (5/5)',
      createdAt: daysAgo(1),
    },
  ]);

  await Notification.insertMany([
    {
      recipient: faculty._id,
      caseRef: c1._id,
      caseId: caseId1,
      type: 'CASE_ASSIGNED',
      title: `Case Assigned: ${caseId1}`,
      message: `${hod.name} assigned "${c1.title}" to you.`,
    },
    {
      recipient: financeStaff._id,
      caseRef: c1._id,
      caseId: caseId1,
      type: 'INTERNAL_NOTE',
      title: `Team Mentioned on ${caseId1}`,
      message: `${faculty.name} tagged finance in an internal note`,
    },
    {
      recipient: counsellor._id,
      caseRef: c2._id,
      caseId: caseId2,
      type: 'CASE_CREATED',
      title: `New Urgent Case: ${caseId2}`,
      message: `${student2.name} raised "${c2.title}"`,
    },
    {
      recipient: facilitiesStaff._id,
      caseRef: c3._id,
      caseId: caseId3,
      type: 'CASE_CREATED',
      title: `New Medium Case: ${caseId3}`,
      message: `${student1.name} raised "${c3.title}"`,
    },
    {
      recipient: principal._id,
      caseRef: c4._id,
      caseId: caseId4,
      type: 'ESCALATION',
      title: `Escalated Case: ${caseId4}`,
      message: `${admin.name} escalated "${c4.title}"`,
    },
    {
      recipient: student1._id,
      caseRef: c1._id,
      caseId: caseId1,
      type: 'NEW_REPLY',
      title: `New Reply on ${caseId1}`,
      message: `${faculty.name} replied to your support case.`,
    },
  ]);

  console.log('[Seed] Seeded 9 users, 5 cases, comments, audit trails, and notifications.');
  console.log('[Seed] Default password for all demo accounts: Unicare@123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
