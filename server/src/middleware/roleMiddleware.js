import { ROLES, STAFF_ROLES } from '../config/constants.js';

/**
 * Restrict route access to specific user roles.
 */
export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action',
      });
    }
    next();
  };
}

/**
 * Ensure user is a non-student staff member.
 */
export function requireStaff(req, res, next) {
  return requireRoles(...STAFF_ROLES)(req, res, next);
}

/**
 * Build a MongoDB query filter restricting SupportCase visibility by role & confidentiality rules.
 */
export function buildCaseScopeFilter(user) {
  const { role, _id, department, supportTeam } = user;

  if (role === ROLES.STUDENT) {
    return { student: _id };
  }

  if (role === ROLES.PRINCIPAL) {
    // Institution-wide oversight; confidential cases remain protected unless assigned/executive/escalated
    return {
      $or: [
        { isConfidential: false },
        { assignedTo: _id },
        { assignedTeam: 'executive' },
        { involvedTeams: 'executive' },
        { status: 'Escalated' },
      ],
    };
  }

  if (role === ROLES.COUNSELLOR) {
    return {
      $or: [
        { assignedTeam: 'counselling' },
        { involvedTeams: 'counselling' },
        { assignedTo: _id },
        { category: 'Mental Health & Wellbeing' },
      ],
    };
  }

  if (role === ROLES.ADMIN) {
    // Administration sees all non-confidential cases plus any confidential cases assigned/escalated to admin/executive
    return {
      $or: [
        { isConfidential: false },
        { assignedTeam: 'administration' },
        { involvedTeams: 'administration' },
        { assignedTo: _id },
      ],
    };
  }

  if (role === ROLES.HOD) {
    // HOD sees non-confidential cases in their department, plus cases assigned to them or their team (if non-confidential)
    const teamScope =
      supportTeam && supportTeam !== 'none'
        ? [{ assignedTeam: supportTeam, isConfidential: false }, { involvedTeams: supportTeam, isConfidential: false }]
        : [];
    return {
      $or: [
        { department, isConfidential: false },
        { assignedTo: _id },
        ...teamScope,
      ],
    };
  }

  if (role === ROLES.FACULTY) {
    // Faculty / Staff see cases assigned directly to them or non-confidential cases in their support team / department academic queue
    const orClauses = [{ assignedTo: _id }, { createdBy: _id }];
    if (supportTeam && supportTeam !== 'none') {
      orClauses.push({ assignedTeam: supportTeam, isConfidential: false });
      orClauses.push({ involvedTeams: supportTeam, isConfidential: false });
    }
    return { $or: orClauses };
  }

  return { student: _id };
}

/**
 * Check if a specific user can access a specific SupportCase document.
 */
export function canUserAccessCase(user, supportCase) {
  const userId = user._id.toString();
  const studentId =
    supportCase.student?._id?.toString() || supportCase.student?.toString();
  const assignedToId =
    supportCase.assignedTo?._id?.toString() || supportCase.assignedTo?.toString();
  const createdById =
    supportCase.createdBy?._id?.toString() || supportCase.createdBy?.toString();

  if (user.role === ROLES.STUDENT) {
    return studentId === userId;
  }

  if (assignedToId === userId || createdById === userId) {
    return true;
  }

  if (user.role === ROLES.COUNSELLOR) {
    return (
      supportCase.assignedTeam === 'counselling' ||
      supportCase.involvedTeams?.includes('counselling') ||
      supportCase.category === 'Mental Health & Wellbeing'
    );
  }

  if (user.role === ROLES.PRINCIPAL) {
    return (
      !supportCase.isConfidential ||
      supportCase.assignedTeam === 'executive' ||
      supportCase.involvedTeams?.includes('executive') ||
      supportCase.status === 'Escalated'
    );
  }

  if (user.role === ROLES.ADMIN) {
    return (
      !supportCase.isConfidential ||
      supportCase.assignedTeam === 'administration' ||
      supportCase.involvedTeams?.includes('administration')
    );
  }

  if (user.role === ROLES.HOD) {
    if (supportCase.isConfidential) return false;
    return (
      supportCase.department === user.department ||
      (user.supportTeam !== 'none' &&
        (supportCase.assignedTeam === user.supportTeam ||
          supportCase.involvedTeams?.includes(user.supportTeam)))
    );
  }

  if (user.role === ROLES.FACULTY) {
    if (supportCase.isConfidential) return false;
    return (
      user.supportTeam !== 'none' &&
      (supportCase.assignedTeam === user.supportTeam ||
        supportCase.involvedTeams?.includes(user.supportTeam))
    );
  }

  return false;
}
