const { ROLES } = require('../config/constants');
const CaseAssignment = require('../models/CaseAssignment');

/**
 * Restricts route access to specified roles.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission to perform this action.',
      });
    }
    next();
  };
}

/**
 * Checks whether the current user is authorized to view a specific Case document.
 * Enforces strict confidentiality for Student Counselling / Mental Wellbeing cases.
 */
async function canViewCase(user, caseDoc) {
  if (!user || !caseDoc) return false;
  const userId = String(user._id);
  const studentId = String(caseDoc.student?._id || caseDoc.student);
  const primaryDeptId = String(caseDoc.primaryDepartment?._id || caseDoc.primaryDepartment);
  const secondaryDeptIds = (caseDoc.secondaryDepartments || []).map((d) => String(d._id || d));
  const userDeptId = user.department ? String(user.department._id || user.department) : null;

  // Confidential cases: ONLY the owning student and COUNSELLOR role may view full details
  if (caseDoc.isConfidential) {
    if (user.role === ROLES.STUDENT) {
      return userId === studentId;
    }
    if (user.role === ROLES.COUNSELLOR) {
      return true;
    }
    // Principal can only view escalated confidential case headers if explicitly escalated,
    // NEVER regular confidential cases or counselling notes.
    if (user.role === ROLES.PRINCIPAL && caseDoc.status === 'Escalated') {
      return true;
    }
    return false;
  }

  // Non-confidential cases
  if (user.role === ROLES.STUDENT) {
    return userId === studentId;
  }
  if (user.role === ROLES.PRINCIPAL) {
    return true;
  }
  if (user.role === ROLES.COUNSELLOR) {
    // Counsellors can view cases in their unit, assigned to them, or where secondary/referred
    if (String(caseDoc.assignedStaff?._id || caseDoc.assignedStaff) === userId) return true;
    if (userDeptId && (primaryDeptId === userDeptId || secondaryDeptIds.includes(userDeptId))) return true;
    return false;
  }
  if ([ROLES.FACULTY, ROLES.HOD, ROLES.ADMINISTRATION].includes(user.role)) {
    if (String(caseDoc.assignedStaff?._id || caseDoc.assignedStaff) === userId) return true;
    if (userDeptId && (primaryDeptId === userDeptId || secondaryDeptIds.includes(userDeptId))) return true;
    // Check if staff has an explicit CaseAssignment / referral for this case
    const assignment = await CaseAssignment.exists({
      case: caseDoc._id,
      $or: [{ assignedTo: user._id }, ...(userDeptId ? [{ department: userDeptId }] : [])],
    });
    if (assignment) return true;
    // Administration can also view cases in Admin-handled categories or where they verify documents
    return false;
  }

  return false;
}

/**
 * Checks whether the current user can modify/update a case.
 */
async function canModifyCase(user, caseDoc) {
  if (!user || !caseDoc) return false;
  if (user.role === ROLES.STUDENT) return false; // Students use dedicated comment/feedback/reply endpoints
  if (caseDoc.isConfidential) {
    return user.role === ROLES.COUNSELLOR;
  }
  return canViewCase(user, caseDoc);
}

module.exports = {
  authorizeRoles,
  canViewCase,
  canModifyCase,
};
