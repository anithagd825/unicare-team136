import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ROLES, SUPPORT_TEAMS } from '../config/constants.js';

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'unicare_dev_secret_change_in_production_2026',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/auth/register
 * Public student registration endpoint.
 */
export async function registerStudent(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      studentId,
      department,
      yearOrSemester,
      phone,
    } = req.body;

    if (!name || !email || !password || !studentId || !department) {
      return res.status(400).json({
        message: 'Name, email, password, student ID, and department are required',
      });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingEmail) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const existingStudentId = await User.findOne({
      studentId: studentId.toUpperCase().trim(),
    });
    if (existingStudentId) {
      return res.status(409).json({ message: 'Student ID is already registered' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: ROLES.STUDENT,
      supportTeam: SUPPORT_TEAMS.NONE,
      department: department.trim(),
      studentId: studentId.toUpperCase().trim(),
      yearOrSemester: yearOrSemester?.trim() || '',
      phone: phone?.trim() || '',
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticate any of the 6 UniCare roles.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+passwordHash'
    );

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been deactivated. Contact Administration.',
      });
    }

    const token = signToken(user);
    res.json({
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 * Return current authenticated user profile.
 */
export async function getMe(req, res) {
  res.json({ user: req.user });
}

/**
 * PATCH /api/auth/me
 * Update own contact info / password.
 */
export async function updateMe(req, res, next) {
  try {
    const { name, phone, yearOrSemester, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (yearOrSemester !== undefined && user.role === ROLES.STUDENT) {
      user.yearOrSemester = yearOrSemester.trim();
    }

    if (newPassword) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ message: 'Current password is required to set a new password' });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      if (newPassword.length < 6) {
        return res
          .status(400)
          .json({ message: 'New password must be at least 6 characters' });
      }
      user.passwordHash = await User.hashPassword(newPassword);
    }

    await user.save();
    res.json({ user: user.toJSON() });
  } catch (error) {
    next(error);
  }
}
