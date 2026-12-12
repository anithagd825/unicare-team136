const StudentProfile = require('../models/StudentProfile');
const User = require('../models/User');
const Case = require('../models/Case');
const RelatedCase = require('../models/RelatedCase');
const { ROLES } = require('../config/constants');

/**
 * Unified Student Profile view:
 * Returns student profile + non-confidential cases across departments so
 * authorized support teams stay joined-up without exposing confidential counselling records.
 */
exports.getUnifiedStudentProfile = async (req, res) => {
  const { studentUserId } = req.params;
  const viewer = req.user;

  // Students can only view their own unified profile
  if (viewer.role === ROLES.STUDENT && String(viewer._id) !== String(studentUserId)) {
    return res.status(403).json({ message: 'Access denied.' });
  }

  const studentUser = await User.findById(studentUserId).select('name email phone department isActive');
  if (!studentUser) {
    return res.status(404).json({ message: 'Student not found.' });
  }

  const profile = await StudentProfile.findOne({ user: studentUserId })
    .populate('academicDepartment', 'name code')
    .populate('facultyAdvisor', 'name email');

  // Strict confidentiality filter: only the student themselves or COUNSELLOR can see confidential cases
  const caseFilter = { student: studentUserId };
  if (viewer.role !== ROLES.STUDENT && viewer.role !== ROLES.COUNSELLOR) {
    caseFilter.isConfidential = false;
  }

  const cases = await Case.find(caseFilter)
    .populate('primaryDepartment', 'name code')
    .populate('secondaryDepartments', 'name code')
    .populate('assignedStaff', 'name email role')
    .sort({ createdAt: -1 });

  const visibleCaseIds = new Set(cases.map((c) => String(c._id)));
  const relatedLinksRaw = await RelatedCase.find({ student: studentUserId })
    .populate('sourceCase', 'caseId title status priority primaryDepartment isConfidential')
    .populate('targetCase', 'caseId title status priority primaryDepartment isConfidential');

  const relatedLinks = relatedLinksRaw.filter(
    (l) =>
      l.sourceCase &&
      l.targetCase &&
      visibleCaseIds.has(String(l.sourceCase._id)) &&
      visibleCaseIds.has(String(l.targetCase._id))
  );

  res.json({
    student: studentUser,
    profile,
    cases,
    relatedLinks,
  });
};

exports.updateMyProfile = async (req, res) => {
  const { name, phone, hostelResident, hostelBlock, transportUser, transportRoute, guardianName, guardianPhone, program, semester } = req.body;

  const user = await User.findById(req.user._id);
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (profile) {
    if (hostelResident !== undefined) profile.hostelResident = Boolean(hostelResident);
    if (hostelBlock !== undefined) profile.hostelBlock = hostelBlock;
    if (transportUser !== undefined) profile.transportUser = Boolean(transportUser);
    if (transportRoute !== undefined) profile.transportRoute = transportRoute;
    if (guardianName !== undefined) profile.guardianName = guardianName;
    if (guardianPhone !== undefined) profile.guardianPhone = guardianPhone;
    if (program !== undefined) profile.program = program;
    if (semester !== undefined) profile.semester = Number(semester);
    await profile.save();
  }

  res.json({ message: 'Profile updated successfully.', user, profile });
};

exports.listStudents = async (req, res) => {
  const profiles = await StudentProfile.find()
    .populate('user', 'name email phone isActive')
    .populate('academicDepartment', 'name code')
    .sort({ studentId: 1 });
  res.json({ students: profiles });
};
