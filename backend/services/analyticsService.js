const Case = require('../models/Case');
const Department = require('../models/Department');
const User = require('../models/User');
const FollowUp = require('../models/FollowUp');
const Document = require('../models/Document');
const Feedback = require('../models/Feedback');
const { OPEN_CASE_STATUSES, ROLES } = require('../config/constants');

/**
 * Predictive & transparent rule-based risk monitoring across active cases.
 * Flags cases at risk of SLA delay, repeated unresolved issues per student,
 * and department workload saturation.
 */
async function getPredictiveMonitoring(filter = {}) {
  const now = new Date();
  const openCases = await Case.find({
    status: { $in: OPEN_CASE_STATUSES },
    ...filter,
  })
    .populate('primaryDepartment', 'name code slaHours')
    .populate('student', 'name email')
    .populate('assignedStaff', 'name');

  const studentOpenCounts = {};
  const deptWorkload = {};

  for (const c of openCases) {
    const sId = String(c.student?._id || c.student);
    studentOpenCounts[sId] = (studentOpenCounts[sId] || 0) + 1;

    const dName = c.primaryDepartment?.name || 'Unassigned';
    deptWorkload[dName] = (deptWorkload[dName] || 0) + 1;
  }

  const atRiskCases = [];
  for (const c of openCases) {
    const reasons = [];
    let riskScore = 0;

    const hoursSinceUpdate = (now - new Date(c.updatedAt)) / (1000 * 60 * 60);
    const hoursOpen = (now - new Date(c.createdAt)) / (1000 * 60 * 60);
    const slaHours = c.primaryDepartment?.slaHours || 48;

    if (c.dueDate && new Date(c.dueDate) < now) {
      reasons.push('Past SLA due date');
      riskScore += 40;
    } else if (c.dueDate && (new Date(c.dueDate) - now) / (1000 * 60 * 60) < 12) {
      reasons.push('Approaching SLA deadline (< 12h)');
      riskScore += 25;
    } else if (hoursOpen > slaHours * 0.8) {
      reasons.push(`Open for ${Math.round(hoursOpen)}h (SLA ${slaHours}h)`);
      riskScore += 20;
    }

    if (hoursSinceUpdate > 48) {
      reasons.push(`No activity for ${Math.round(hoursSinceUpdate)}h`);
      riskScore += 25;
    }

    if (!c.assignedStaff && hoursOpen > 12) {
      reasons.push('Unassigned for > 12h');
      riskScore += 20;
    }

    if (c.priority === 'Urgent') {
      reasons.push('Urgent priority');
      riskScore += 20;
    } else if (c.priority === 'High') {
      riskScore += 10;
    }

    const sId = String(c.student?._id || c.student);
    if (studentOpenCounts[sId] >= 2) {
      reasons.push(`Student has ${studentOpenCounts[sId]} concurrent open cases`);
      riskScore += 15;
    }

    if (riskScore >= 25) {
      atRiskCases.push({
        _id: c._id,
        caseId: c.caseId,
        title: c.isConfidential ? '[Confidential Support Case]' : c.title,
        category: c.category,
        priority: c.priority,
        status: c.status,
        department: c.primaryDepartment?.name || 'Unknown',
        assignedStaff: c.assignedStaff?.name || 'Unassigned',
        riskScore: Math.min(riskScore, 100),
        riskLevel: riskScore >= 60 ? 'Critical' : riskScore >= 40 ? 'High' : 'Moderate',
        reasons,
        isConfidential: c.isConfidential,
      });
    }
  }

  atRiskCases.sort((a, b) => b.riskScore - a.riskScore);

  const workloadPatterns = Object.entries(deptWorkload).map(([department, openCount]) => ({
    department,
    openCases: openCount,
    loadStatus: openCount >= 8 ? 'High Load' : openCount >= 4 ? 'Moderate' : 'Normal',
  }));

  return {
    atRiskCases: atRiskCases.slice(0, 20),
    workloadPatterns,
    methodology: 'Rule-based transparent SLA, inactivity, repeat-case, and priority scoring (no unvalidated black-box accuracy claims).',
  };
}

/**
 * Build role-specific dashboard analytics directly from MongoDB.
 */
async function getDashboardAnalytics(user) {
  const role = user.role;
  const userDeptId = user.department?._id || user.department || null;

  if (role === ROLES.STUDENT) {
    const myCases = await Case.find({ student: user._id }).populate('primaryDepartment', 'name code');
    const total = myCases.length;
    const open = myCases.filter((c) => OPEN_CASE_STATUSES.includes(c.status)).length;
    const inProgress = myCases.filter((c) => ['Assigned', 'In Progress', 'Under Review'].includes(c.status)).length;
    const resolved = myCases.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;

    const statusBreakdown = Object.entries(
      myCases.reduce((acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    const upcomingFollowUps = await FollowUp.find({
      student: user._id,
      status: 'scheduled',
      scheduledFor: { $gte: new Date() },
    })
      .sort({ scheduledFor: 1 })
      .limit(5)
      .populate('case', 'caseId title');

    return {
      summary: { total, open, inProgress, resolved },
      statusBreakdown,
      recentCases: myCases.slice(0, 6),
      upcomingFollowUps,
    };
  }

  if (role === ROLES.FACULTY) {
    const query = {
      isConfidential: false,
      $or: [{ assignedStaff: user._id }, ...(userDeptId ? [{ primaryDepartment: userDeptId }] : [])],
    };
    const cases = await Case.find(query).populate('primaryDepartment', 'name').populate('student', 'name');
    const assignedToMe = cases.filter((c) => String(c.assignedStaff) === String(user._id));
    const pending = assignedToMe.filter((c) => OPEN_CASE_STATUSES.includes(c.status));
    const urgent = assignedToMe.filter((c) => c.priority === 'Urgent' && OPEN_CASE_STATUSES.includes(c.status));
    const followUpsDue = await FollowUp.countDocuments({
      assignedTo: user._id,
      status: 'scheduled',
      isConfidential: false,
    });

    return {
      summary: {
        assignedCases: assignedToMe.length,
        pendingCases: pending.length,
        urgentCases: urgent.length,
        followUpsRequired: followUpsDue,
      },
      departmentQueueCount: cases.filter((c) => !c.assignedStaff).length,
      recentCases: assignedToMe.slice(0, 8),
    };
  }

  if (role === ROLES.HOD) {
    const deptFilter = userDeptId
      ? { isConfidential: false, $or: [{ primaryDepartment: userDeptId }, { secondaryDepartments: userDeptId }] }
      : { isConfidential: false };
    const cases = await Case.find(deptFilter).populate('assignedStaff', 'name').populate('student', 'name');
    const now = new Date();

    const total = cases.length;
    const unassigned = cases.filter((c) => !c.assignedStaff && OPEN_CASE_STATUSES.includes(c.status)).length;
    const overdue = cases.filter(
      (c) => OPEN_CASE_STATUSES.includes(c.status) && c.dueDate && new Date(c.dueDate) < now
    ).length;
    const resolved = cases.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;
    const escalated = cases.filter((c) => c.status === 'Escalated').length;

    const staffMap = {};
    for (const c of cases) {
      const staffName = c.assignedStaff?.name || 'Unassigned';
      if (!staffMap[staffName]) {
        staffMap[staffName] = { name: staffName, open: 0, resolved: 0, total: 0 };
      }
      staffMap[staffName].total += 1;
      if (['Resolved', 'Closed'].includes(c.status)) staffMap[staffName].resolved += 1;
      else staffMap[staffName].open += 1;
    }

    const categoryBreakdown = Object.entries(
      cases.reduce((acc, c) => {
        acc[c.category] = (acc[c.category] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    const predictive = await getPredictiveMonitoring(userDeptId ? { primaryDepartment: userDeptId, isConfidential: false } : { isConfidential: false });

    return {
      summary: { total, unassigned, overdue, resolved, escalated },
      staffPerformance: Object.values(staffMap),
      categoryBreakdown,
      atRiskCases: predictive.atRiskCases,
    };
  }

  if (role === ROLES.ADMINISTRATION) {
    const adminQuery = {
      isConfidential: false,
      $or: [
        ...(userDeptId ? [{ primaryDepartment: userDeptId }, { secondaryDepartments: userDeptId }] : []),
        { category: { $in: ['Fee and Scholarship Issues', 'Other Issues'] } },
      ],
    };
    const cases = await Case.find(adminQuery).populate('student', 'name').populate('primaryDepartment', 'name');
    const pendingDocs = await Document.countDocuments({ verificationStatus: 'pending', isConfidential: false });
    const verifiedDocs = await Document.countDocuments({ verificationStatus: 'verified', isConfidential: false });

    return {
      summary: {
        totalAdminCases: cases.length,
        openAdminCases: cases.filter((c) => OPEN_CASE_STATUSES.includes(c.status)).length,
        resolvedAdminCases: cases.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length,
        pendingDocumentVerifications: pendingDocs,
        verifiedDocuments: verifiedDocs,
      },
      recentCases: cases.slice(0, 8),
    };
  }

  if (role === ROLES.COUNSELLOR) {
    const cases = await Case.find({
      $or: [{ isConfidential: true }, ...(userDeptId ? [{ primaryDepartment: userDeptId }] : [])],
    })
      .populate('student', 'name email')
      .populate('assignedStaff', 'name');

    const scheduledFollowUps = await FollowUp.find({ status: 'scheduled', isConfidential: true })
      .sort({ scheduledFor: 1 })
      .populate('case', 'caseId title')
      .populate('student', 'name');

    return {
      summary: {
        totalConfidentialCases: cases.length,
        activeCases: cases.filter((c) => OPEN_CASE_STATUSES.includes(c.status)).length,
        highUrgentCases: cases.filter((c) => ['High', 'Urgent'].includes(c.priority) && OPEN_CASE_STATUSES.includes(c.status)).length,
        scheduledFollowUps: scheduledFollowUps.length,
      },
      upcomingFollowUps: scheduledFollowUps.slice(0, 8),
      recentCases: cases.slice(0, 8),
    };
  }

  // PRINCIPAL / SUPER ADMIN institution-wide analytics
  const [totalStudents, allCases, departments, feedbacks] = await Promise.all([
    User.countDocuments({ role: ROLES.STUDENT, isActive: true }),
    Case.find().populate('primaryDepartment', 'name code'),
    Department.find({ isActive: true }).select('name code slaHours'),
    Feedback.find().select('rating'),
  ]);

  const totalCases = allCases.length;
  const openCases = allCases.filter((c) => OPEN_CASE_STATUSES.includes(c.status)).length;
  const resolvedCases = allCases.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;
  const escalatedCases = allCases.filter((c) => c.status === 'Escalated').length;

  // Average resolution time in hours
  const resolvedWithTime = allCases.filter((c) => c.resolvedAt && c.createdAt);
  const avgResolutionHours =
    resolvedWithTime.length > 0
      ? Math.round(
          resolvedWithTime.reduce((sum, c) => sum + (new Date(c.resolvedAt) - new Date(c.createdAt)) / 3600000, 0) /
            resolvedWithTime.length
        )
      : 0;

  const avgRating =
    feedbacks.length > 0
      ? Number((feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(2))
      : 0;

  // Department-wise comparison
  const deptStatsMap = {};
  departments.forEach((d) => {
    deptStatsMap[d.name] = { department: d.name, code: d.code, total: 0, open: 0, resolved: 0, escalated: 0 };
  });
  for (const c of allCases) {
    const dName = c.primaryDepartment?.name || 'Other';
    if (!deptStatsMap[dName]) {
      deptStatsMap[dName] = { department: dName, code: 'OTH', total: 0, open: 0, resolved: 0, escalated: 0 };
    }
    deptStatsMap[dName].total += 1;
    if (['Resolved', 'Closed'].includes(c.status)) deptStatsMap[dName].resolved += 1;
    else deptStatsMap[dName].open += 1;
    if (c.status === 'Escalated') deptStatsMap[dName].escalated += 1;
  }

  // Monthly case trend (last 6 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap[key] = { month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`, submitted: 0, resolved: 0 };
  }
  for (const c of allCases) {
    const cd = new Date(c.createdAt);
    const key = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyMap[key]) monthlyMap[key].submitted += 1;
    if (c.resolvedAt) {
      const rd = new Date(c.resolvedAt);
      const rKey = `${rd.getFullYear()}-${String(rd.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap[rKey]) monthlyMap[rKey].resolved += 1;
    }
  }

  const categoryDistribution = Object.entries(
    allCases.reduce((acc, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const priorityDistribution = Object.entries(
    allCases.reduce((acc, c) => {
      acc[c.priority] = (acc[c.priority] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const predictive = await getPredictiveMonitoring({ isConfidential: false });

  return {
    summary: {
      totalStudents,
      totalCases,
      openCases,
      resolvedCases,
      escalatedCases,
      avgResolutionHours,
      avgRating,
    },
    departmentDistribution: Object.values(deptStatsMap),
    monthlyTrends: Object.values(monthlyMap),
    categoryDistribution,
    priorityDistribution,
    predictive,
  };
}

module.exports = {
  getPredictiveMonitoring,
  getDashboardAnalytics,
};
