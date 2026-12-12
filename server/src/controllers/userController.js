import User from '../models/User.js';
import { ROLES, ROLE_LIST, STAFF_ROLES, SUPPORT_TEAM_LIST } from '../config/constants.js';

/**
 * GET /api/users/staff
 * Returns active staff members across teams for case assignment dropdowns.
 */
export async function getStaffDirectory(req, res, next) {
  try {
    const { team } = req.query;
    const filter = {
      role: { $in: STAFF_ROLES },
      isActive: true,
    };
    if (team) {
      filter.supportTeam = team;
    }

    const staff = await User.find(filter)
      .select('name email role department supportTeam')
      .sort({ role: 1, name: 1 });

    res.json({ staff });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users
 * Admin & Principal view of all users.
 */
export async function getAllUsers(req, res, next) {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role && ROLE_LIST.includes(role)) {
      filter.role = role;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { studentId: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/users
 * Administration provisions a new user (e.g., Faculty, HOD, Counsellor, Principal, Admin, or Student).
 */
export async function createUserByAdmin(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      supportTeam,
      studentId,
      yearOrSemester,
      phone,
    } = req.body;

    if (!name || !email || !password || !role) {
      return res
        .status(400)
        .json({ message: 'Name, email, password, and role are required' });
    }
    if (!ROLE_LIST.includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const passwordHash = await User.hashPassword(password);
    const userPayload = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      department: department?.trim() || 'Administration',
      supportTeam:
        supportTeam && SUPPORT_TEAM_LIST.includes(supportTeam)
          ? supportTeam
          : role === ROLES.COUNSELLOR
          ? 'counselling'
          : role === ROLES.PRINCIPAL
          ? 'executive'
          : role === ROLES.ADMIN
          ? 'administration'
          : role === ROLES.STUDENT
          ? 'none'
          : 'academic',
      yearOrSemester: yearOrSemester?.trim() || '',
      phone: phone?.trim() || '',
    };

    if (studentId) {
      userPayload.studentId = studentId.toUpperCase().trim();
    }

    const user = await User.create(userPayload);
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/users/:id
 * Administration updates user role, department, support team, or active state.
 */
export async function updateUserByAdmin(req, res, next) {
  try {
    const { role, department, supportTeam, isActive, name } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (role && ROLE_LIST.includes(role)) user.role = role;
    if (department) user.department = department.trim();
    if (supportTeam && SUPPORT_TEAM_LIST.includes(supportTeam)) {
      user.supportTeam = supportTeam;
    }
    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();
    res.json({ user });
  } catch (error) {
    next(error);
  }
}
