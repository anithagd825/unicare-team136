const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { ROLES } = require('../config/constants');
const { generateStudentId } = require('../utils/caseIdGenerator');

exports.listUsers = async (req, res) => {
  const { role, department, search, isActive } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (department) filter.department = department;
  if (isActive !== undefined && isActive !== '') filter.isActive = isActive === 'true';
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter)
    .populate('department', 'name code')
    .sort({ createdAt: -1 });

  res.json({ users });
};

exports.listAssignableStaff = async (req, res) => {
  const { departmentId } = req.query;
  const filter = {
    isActive: true,
    role: { $in: [ROLES.FACULTY, ROLES.HOD, ROLES.ADMINISTRATION, ROLES.COUNSELLOR] },
  };
  if (departmentId) {
    filter.department = departmentId;
  }
  const staff = await User.find(filter)
    .select('name email role department employeeId')
    .populate('department', 'name code')
    .sort({ name: 1 });

  res.json({ staff });
};

exports.createUser = async (req, res) => {
  const { name, email, password, role, department, employeeId, phone, program, semester } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered.' });
  }

  const passwordHash = await User.hashPassword(password || 'Temp@1234');
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    department: department || null,
    employeeId: employeeId || null,
    phone: phone || '',
  });

  if (role === ROLES.STUDENT) {
    const studentId = await generateStudentId();
    await StudentProfile.create({
      user: user._id,
      studentId,
      program: program || 'B.Tech Computer Science',
      semester: Number(semester) || 1,
      academicDepartment: department || null,
    });
  }

  const populated = await User.findById(user._id).populate('department', 'name code');
  res.status(201).json({ message: 'User created successfully.', user: populated });
};

exports.updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, role, department, employeeId, phone, isActive } = req.body;

  const user = await User.findById(id);
  if (!user) return res.status(404).json({ message: 'User not found.' });

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (department !== undefined) user.department = department || null;
  if (employeeId !== undefined) user.employeeId = employeeId;
  if (phone !== undefined) user.phone = phone;
  if (isActive !== undefined) user.isActive = Boolean(isActive);

  await user.save();
  const populated = await User.findById(user._id).populate('department', 'name code');
  res.json({ message: 'User updated successfully.', user: populated });
};
