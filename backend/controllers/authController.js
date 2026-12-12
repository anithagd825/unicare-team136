const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Department = require('../models/Department');
const { ROLES } = require('../config/constants');
const { generateStudentId } = require('../utils/caseIdGenerator');

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'unicare_dev_jwt_secret_key_change_in_production_2026';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.resetToken;
  delete obj.resetTokenExpiry;
  return obj;
}

exports.registerStudent = async (req, res) => {
  const { name, email, password, phone, program, semester, batch, departmentId } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  let deptId = departmentId || null;
  if (!deptId) {
    const acad = await Department.findOne({ code: 'ACAD' });
    deptId = acad?._id || null;
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: ROLES.STUDENT, // Registration always creates STUDENT role; privileged roles require Principal/Admin
    department: deptId,
    phone: phone || '',
  });

  const studentId = await generateStudentId();
  const profile = await StudentProfile.create({
    user: user._id,
    studentId,
    program: program || 'B.Tech Computer Science',
    semester: Number(semester) || 1,
    batch: batch || `${new Date().getFullYear()}-${new Date().getFullYear() + 4}`,
    academicDepartment: deptId,
  });

  const populatedUser = await User.findById(user._id).populate('department', 'name code isConfidentialUnit');
  const token = signToken(user);

  res.status(201).json({
    message: 'Student account registered successfully.',
    token,
    user: sanitizeUser(populatedUser),
    studentProfile: profile,
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+passwordHash')
    .populate('department', 'name code isConfidentialUnit');

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }
  if (!user.isActive) {
    return res.status(403).json({ message: 'Your account has been deactivated. Contact administration.' });
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  user.lastLogin = new Date();
  await user.save();

  let studentProfile = null;
  if (user.role === ROLES.STUDENT) {
    studentProfile = await StudentProfile.findOne({ user: user._id }).populate('academicDepartment', 'name code');
  }

  const token = signToken(user);
  res.json({
    token,
    user: sanitizeUser(user),
    studentProfile,
  });
};

exports.getMe = async (req, res) => {
  let studentProfile = null;
  if (req.user.role === ROLES.STUDENT) {
    studentProfile = await StudentProfile.findOne({ user: req.user._id })
      .populate('academicDepartment', 'name code')
      .populate('facultyAdvisor', 'name email');
  }
  res.json({
    user: sanitizeUser(req.user),
    studentProfile,
  });
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Generic response to avoid account enumeration
    return res.json({
      message: 'If an account matches that email, password reset instructions have been generated.',
    });
  }

  const rawToken = crypto.randomBytes(20).toString('hex');
  user.resetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  res.json({
    message: 'Password reset token generated. Use the reset code below within 30 minutes.',
    ...(process.env.NODE_ENV !== 'production' ? { resetTokenDemo: rawToken } : {}),
  });
};

exports.resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  const hashed = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetToken: hashed,
    resetTokenExpiry: { $gt: new Date() },
  }).select('+resetToken +resetTokenExpiry');

  if (!user) {
    return res.status(400).json({ message: 'Reset token is invalid or has expired.' });
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.resetToken = null;
  user.resetTokenExpiry = null;
  await user.save();

  res.json({ message: 'Password updated successfully. You can now log in.' });
};
