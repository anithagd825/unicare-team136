const Case = require('../models/Case');
const StudentProfile = require('../models/StudentProfile');
const Department = require('../models/Department');
const Category = require('../models/Category');
const RelatedCase = require('../models/RelatedCase');
const CaseAssignment = require('../models/CaseAssignment');
const CaseComment = require('../models/CaseComment');
const CaseHistory = require('../models/CaseHistory');
const Document = require('../models/Document');
const FollowUp = require('../models/FollowUp');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const { generateCaseId } = require('../utils/caseIdGenerator');
const { canViewCase, canModifyCase } = require('../middleware/rbac');
const { ROLES, CONFIDENTIAL_CATEGORIES, COMMENT_VISIBILITY } = require('../config/constants');
const aiService = require('../services/aiService');
const {
  createNotification,
  notifyDepartmentStaff,
  notifyRelatedCaseTeams,
  notifyMany,
} = require('../services/notificationService');

exports.createCase = async (req, res) => {
  const { title, description, category, priority, primaryDepartmentId, relatedCaseId } = req.body;
  const studentUser = req.user;

  const aiResult = await aiService.classifyCase(title, description);

  // Resolve department from explicit ID, category default, or AI suggestion
  let department = null;
  if (primaryDepartmentId) {
    department = await Department.findById(primaryDepartmentId);
  }
  if (!department && category) {
    const catDoc = await Category.findOne({ name: category }).populate('defaultDepartment');
    department = catDoc?.defaultDepartment || null;
  }
  if (!department && aiResult?.suggestedDepartmentCode) {
    department = await Department.findOne({ code: aiResult.suggestedDepartmentCode });
  }
  if (!department) {
    department = await Department.findOne({ code: 'ADMIN' });
  }

  const finalCategory = category || aiResult.suggestedCategory || 'Other Issues';
  const isConfidential =
    CONFIDENTIAL_CATEGORIES.includes(finalCategory) || Boolean(department?.isConfidentialUnit);

  // Sensitive categories do not auto-escalate silently; flagged for human review
  const finalPriority = priority || aiResult.suggestedPriority || 'Medium';
  const caseId = await generateCaseId();
  const profile = await StudentProfile.findOne({ user: studentUser._id });

  const slaHours = department?.slaHours || 48;
  const dueDate = new Date(Date.now() + slaHours * 3600000);

  // If confidential, auto-route to an available Counsellor
  let assignedStaff = null;
  let initialStatus = 'Submitted';
  if (isConfidential) {
    const counsellor = await User.findOne({ role: ROLES.COUNSELLOR, isActive: true });
    if (counsellor) {
      assignedStaff = counsellor._id;
      initialStatus = 'Assigned';
    }
  }

  const newCase = await Case.create({
    caseId,
    student: studentUser._id,
    studentProfile: profile?._id || null,
    title,
    description,
    category: finalCategory,
    priority: finalPriority,
    status: initialStatus,
    primaryDepartment: department._id,
    assignedStaff,
    isConfidential,
    requiresHumanPriorityReview: Boolean(aiResult?.requiresHumanReview || isConfidential),
    dueDate,
    aiMetadata: {
      suggestedCategory: aiResult.suggestedCategory || '',
      suggestedDepartment: aiResult.suggestedDepartmentName || '',
      suggestedPriority: aiResult.suggestedPriority || '',
      keywords: aiResult.keywords || [],
      provider: aiResult.provider || 'node-rule-engine',
      lastAnalyzedAt: new Date(),
    },
  });

  await CaseHistory.create({
    case: newCase._id,
    actor: studentUser._id,
    actorRole: studentUser.role,
    department: department._id,
    action: isConfidential ? 'Confidential Case Submitted' : 'Case Submitted',
    newValue: initialStatus,
    details: `Case ${caseId} routed to ${department.name}.`,
    visibility: isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  if (relatedCaseId && !isConfidential) {
    const target = await Case.findById(relatedCaseId);
    if (target && String(target.student) === String(studentUser._id) && !target.isConfidential) {
      await RelatedCase.create({
        sourceCase: newCase._id,
        targetCase: target._id,
        student: studentUser._id,
        relationshipType: 'linked_issue',
        note: 'Linked by student during submission.',
        createdBy: studentUser._id,
      });
    }
  }

  await createNotification({
    recipient: studentUser._id,
    title: `Case Submitted: ${caseId}`,
    message: `Your support request "${title}" has been logged with ${department.name}.`,
    type: 'case_submitted',
    relatedCase: newCase._id,
    actionUrl: `/cases/${newCase._id}`,
  });

  await notifyDepartmentStaff(
    department._id,
    {
      title: `New ${finalPriority} Case: ${caseId}`,
      message: isConfidential
        ? 'A new confidential wellbeing request has been routed to Student Counselling.'
        : `${studentUser.name} submitted "${title}" (${finalCategory}).`,
      type: 'case_submitted',
      relatedCase: newCase._id,
      actionUrl: `/cases/${newCase._id}`,
    },
    studentUser._id
  );

  const populated = await Case.findById(newCase._id)
    .populate('primaryDepartment', 'name code')
    .populate('assignedStaff', 'name email role');

  res.status(201).json({
    message: 'Support case submitted successfully.',
    case: populated,
  });
};

exports.listCases = async (req, res) => {
  const {
    search,
    category,
    status,
    priority,
    departmentId,
    assignedToMe,
    unassignedOnly,
    overdueOnly,
    page = 1,
    limit = 15,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const user = req.user;
  const userDeptId = user.department?._id || user.department || null;

  // Base RBAC visibility scope
  const accessConditions = [];

  if (user.role === ROLES.STUDENT) {
    accessConditions.push({ student: user._id });
  } else if (user.role === ROLES.COUNSELLOR) {
    accessConditions.push({
      $or: [
        { isConfidential: true },
        { assignedStaff: user._id },
        ...(userDeptId ? [{ primaryDepartment: userDeptId }, { secondaryDepartments: userDeptId }] : []),
      ],
    });
  } else if (user.role === ROLES.PRINCIPAL) {
    accessConditions.push({
      $or: [{ isConfidential: false }, { isConfidential: true, status: 'Escalated' }],
    });
  } else {
    // FACULTY, HOD, ADMINISTRATION: NEVER see confidential counselling cases
    const assignedCaseIds = await CaseAssignment.distinct('case', {
      $or: [{ assignedTo: user._id }, ...(userDeptId ? [{ department: userDeptId }] : [])],
    });

    const deptOr = [{ assignedStaff: user._id }, { _id: { $in: assignedCaseIds } }];
    if (userDeptId) {
      deptOr.push({ primaryDepartment: userDeptId }, { secondaryDepartments: userDeptId });
    }
    if (user.role === ROLES.ADMINISTRATION) {
      deptOr.push({ category: { $in: ['Fee and Scholarship Issues', 'Other Issues'] } });
    }
    accessConditions.push({ isConfidential: false, $or: deptOr });
  }

  const filter = accessConditions.length > 0 ? { $and: accessConditions } : {};
  const extraFilters = [];

  if (search) {
    extraFilters.push({
      $or: [
        { caseId: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ],
    });
  }
  if (category) extraFilters.push({ category });
  if (status) extraFilters.push({ status });
  if (priority) extraFilters.push({ priority });
  if (departmentId) {
    extraFilters.push({ $or: [{ primaryDepartment: departmentId }, { secondaryDepartments: departmentId }] });
  }
  if (assignedToMe === 'true') {
    extraFilters.push({ assignedStaff: user._id });
  }
  if (unassignedOnly === 'true') {
    extraFilters.push({ assignedStaff: null });
  }
  if (overdueOnly === 'true') {
    extraFilters.push({
      dueDate: { $lt: new Date() },
      status: { $nin: ['Resolved', 'Closed'] },
    });
  }

  const finalQuery = extraFilters.length > 0 ? { $and: [filter, ...extraFilters] } : filter;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const allowedSorts = ['createdAt', 'updatedAt', 'priority', 'status', 'dueDate', 'caseId'];
  const sortField = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
  const sortDir = sortOrder === 'asc' ? 1 : -1;

  const [cases, total] = await Promise.all([
    Case.find(finalQuery)
      .populate('student', 'name email')
      .populate('primaryDepartment', 'name code')
      .populate('secondaryDepartments', 'name code')
      .populate('assignedStaff', 'name email role')
      .sort({ [sortField]: sortDir })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Case.countDocuments(finalQuery),
  ]);

  res.json({
    cases,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

exports.getCaseById = async (req, res) => {
  const { id } = req.params;
  const caseDoc = await Case.findById(id)
    .populate('student', 'name email phone')
    .populate('studentProfile')
    .populate('primaryDepartment', 'name code contactEmail slaHours')
    .populate('secondaryDepartments', 'name code')
    .populate('assignedStaff', 'name email role')
    .populate('resolutionApprovedBy', 'name role');

  if (!caseDoc) {
    return res.status(404).json({ message: 'Case not found.' });
  }

  const allowed = await canViewCase(req.user, caseDoc);
  if (!allowed) {
    return res.status(403).json({
      message: 'Access denied. You are not authorized to view this case.',
    });
  }

  // Scope comments & history strictly by role
  let commentVisibilityFilter = {};
  let historyVisibilityFilter = {};

  if (req.user.role === ROLES.STUDENT) {
    commentVisibilityFilter = { visibility: COMMENT_VISIBILITY.PUBLIC_STUDENT };
    historyVisibilityFilter = { visibility: 'all_authorized' };
  } else if (req.user.role !== ROLES.COUNSELLOR) {
    commentVisibilityFilter = { visibility: { $ne: COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL } };
    historyVisibilityFilter = { visibility: { $ne: 'counsellor_only' } };
  }

  const [comments, history, assignments, documents, followUps, feedback, relatedRaw] = await Promise.all([
    CaseComment.find({ case: caseDoc._id, ...commentVisibilityFilter })
      .populate('author', 'name role')
      .populate('department', 'name code')
      .sort({ createdAt: 1 }),
    CaseHistory.find({ case: caseDoc._id, ...historyVisibilityFilter })
      .populate('actor', 'name role')
      .populate('department', 'name code')
      .sort({ createdAt: 1 }),
    CaseAssignment.find({ case: caseDoc._id })
      .populate('department', 'name code')
      .populate('assignedTo', 'name email role')
      .populate('assignedBy', 'name role')
      .sort({ createdAt: -1 }),
    Document.find({ case: caseDoc._id })
      .populate('uploadedBy', 'name role')
      .populate('verifiedBy', 'name role')
      .sort({ createdAt: -1 }),
    FollowUp.find({
      case: caseDoc._id,
      ...(req.user.role !== ROLES.COUNSELLOR && req.user.role !== ROLES.STUDENT ? { isConfidential: false } : {}),
    })
      .populate('assignedTo', 'name role')
      .populate('scheduledBy', 'name role')
      .sort({ scheduledFor: 1 }),
    Feedback.findOne({ case: caseDoc._id }),
    RelatedCase.find({ $or: [{ sourceCase: caseDoc._id }, { targetCase: caseDoc._id }] })
      .populate({
        path: 'sourceCase targetCase',
        select: 'caseId title status priority category primaryDepartment isConfidential',
        populate: { path: 'primaryDepartment', select: 'name code' },
      })
      .populate('createdBy', 'name role'),
  ]);

  // Filter out confidential related cases unless student or counsellor
  const relatedCases = relatedRaw
    .map((rel) => {
      const other = String(rel.sourceCase?._id) === String(caseDoc._id) ? rel.targetCase : rel.sourceCase;
      if (!other) return null;
      if (other.isConfidential && req.user.role !== ROLES.STUDENT && req.user.role !== ROLES.COUNSELLOR) {
        return null;
      }
      return {
        _id: rel._id,
        relationshipType: rel.relationshipType,
        note: rel.note,
        linkedCase: other,
        createdBy: rel.createdBy,
      };
    })
    .filter(Boolean);

  res.json({
    case: caseDoc,
    comments,
    history,
    assignments,
    documents,
    followUps,
    feedback,
    relatedCases,
  });
};

exports.updateCase = async (req, res) => {
  const { id } = req.params;
  const { status, priority, resolutionDetails, escalationReason } = req.body;

  const caseDoc = await Case.findById(id);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canModifyCase(req.user, caseDoc);
  if (!allowed) {
    return res.status(403).json({ message: 'You are not authorized to update this case.' });
  }

  const prevStatus = caseDoc.status;
  const prevPriority = caseDoc.priority;
  const historyEntries = [];

  if (status && status !== caseDoc.status) {
    caseDoc.status = status;
    if (status === 'Resolved') caseDoc.resolvedAt = new Date();
    if (status === 'Closed') caseDoc.closedAt = new Date();
    if (status === 'Escalated') {
      caseDoc.escalatedAt = new Date();
      caseDoc.escalationReason = escalationReason || 'Escalated for senior review.';
    }
    historyEntries.push({
      case: caseDoc._id,
      actor: req.user._id,
      actorRole: req.user.role,
      department: req.user.department?._id || req.user.department || caseDoc.primaryDepartment,
      action: 'Status Updated',
      previousValue: prevStatus,
      newValue: status,
      details: escalationReason || resolutionDetails || `Status changed from ${prevStatus} to ${status}.`,
      visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
    });
  }

  if (priority && priority !== caseDoc.priority) {
    caseDoc.priority = priority;
    caseDoc.requiresHumanPriorityReview = false;
    historyEntries.push({
      case: caseDoc._id,
      actor: req.user._id,
      actorRole: req.user.role,
      department: req.user.department?._id || req.user.department || caseDoc.primaryDepartment,
      action: 'Priority Updated',
      previousValue: prevPriority,
      newValue: priority,
      details: `Priority adjusted from ${prevPriority} to ${priority}.`,
      visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
    });
  }

  if (resolutionDetails !== undefined) {
    caseDoc.resolutionDetails = resolutionDetails;
  }

  await caseDoc.save();
  if (historyEntries.length > 0) {
    await CaseHistory.insertMany(historyEntries);
  }

  // Notifications
  if (status && status !== prevStatus) {
    let notifType = 'case_updated';
    if (status === 'Waiting for Student') notifType = 'info_requested';
    else if (status === 'Escalated') notifType = 'case_escalated';
    else if (status === 'Resolved') notifType = 'case_resolved';

    await createNotification({
      recipient: caseDoc.student,
      title: `Case ${caseDoc.caseId}: ${status}`,
      message:
        status === 'Waiting for Student'
          ? 'Additional information is requested on your case. Please reply in the portal.'
          : `Your case status changed from ${prevStatus} to ${status}.`,
      type: notifType,
      relatedCase: caseDoc._id,
      actionUrl: `/cases/${caseDoc._id}`,
    });

    if (status === 'Escalated') {
      const principals = await User.find({ role: ROLES.PRINCIPAL, isActive: true }).select('_id');
      await notifyMany(
        principals.map((p) => p._id),
        {
          title: `Escalated Case: ${caseDoc.caseId}`,
          message: caseDoc.escalationReason || `Case ${caseDoc.caseId} was escalated by ${req.user.name}.`,
          type: 'case_escalated',
          relatedCase: caseDoc._id,
          actionUrl: `/cases/${caseDoc._id}`,
        }
      );
    }

    await notifyRelatedCaseTeams(
      caseDoc,
      req.user._id,
      `Linked case ${caseDoc.caseId} transitioned to "${status}".`
    );
  }

  const updated = await Case.findById(caseDoc._id)
    .populate('primaryDepartment', 'name code')
    .populate('secondaryDepartments', 'name code')
    .populate('assignedStaff', 'name email role');

  res.json({ message: 'Case updated successfully.', case: updated });
};

exports.assignStaff = async (req, res) => {
  const { id } = req.params;
  const { staffId, instructions } = req.body;

  const caseDoc = await Case.findById(id);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canModifyCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to assign this case.' });

  const staff = await User.findById(staffId);
  if (!staff || !staff.isActive) return res.status(404).json({ message: 'Target staff member not found.' });

  caseDoc.assignedStaff = staff._id;
  if (caseDoc.status === 'Submitted' || caseDoc.status === 'Under Review') {
    caseDoc.status = 'Assigned';
  }
  await caseDoc.save();

  await CaseAssignment.create({
    case: caseDoc._id,
    department: staff.department || caseDoc.primaryDepartment,
    assignedTo: staff._id,
    assignedBy: req.user._id,
    roleInCase: 'primary',
    status: 'accepted',
    instructions: instructions || '',
  });

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: caseDoc.primaryDepartment,
    action: 'Staff Assigned',
    newValue: staff.name,
    details: instructions || `Assigned to ${staff.name}.`,
    visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  await notifyMany([staff._id, caseDoc.student], {
    title: `Case Assigned: ${caseDoc.caseId}`,
    message: `Case "${caseDoc.title}" has been assigned to ${staff.name}.`,
    type: 'case_assigned',
    relatedCase: caseDoc._id,
    actionUrl: `/cases/${caseDoc._id}`,
  });

  res.json({ message: 'Staff assigned successfully.', assignedStaff: staff });
};

exports.approveResolution = async (req, res) => {
  const { id } = req.params;
  const { resolutionDetails } = req.body;

  const caseDoc = await Case.findById(id);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canModifyCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to approve resolution.' });

  if (resolutionDetails) caseDoc.resolutionDetails = resolutionDetails;
  caseDoc.status = 'Resolved';
  caseDoc.resolvedAt = caseDoc.resolvedAt || new Date();
  caseDoc.resolutionApprovedBy = req.user._id;
  caseDoc.resolutionApprovedAt = new Date();
  await caseDoc.save();

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || caseDoc.primaryDepartment,
    action: 'Resolution Approved',
    newValue: 'Resolved',
    details: caseDoc.resolutionDetails || 'Department-level resolution approved.',
    visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  await createNotification({
    recipient: caseDoc.student,
    title: `Case Resolved: ${caseDoc.caseId}`,
    message: 'Your case has been resolved and approved. Please submit feedback on your experience.',
    type: 'case_resolved',
    relatedCase: caseDoc._id,
    actionUrl: `/cases/${caseDoc._id}`,
  });

  await notifyRelatedCaseTeams(caseDoc, req.user._id, `Linked case ${caseDoc.caseId} was marked Resolved.`);

  res.json({ message: 'Resolution approved.', case: caseDoc });
};

/**
 * Multi-Department Collaboration / Cross-Department Referral
 */
exports.requestDepartmentCollaboration = async (req, res) => {
  const { id } = req.params;
  const { departmentId, assignedToId, roleInCase = 'secondary', instructions } = req.body;

  const caseDoc = await Case.findById(id);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canModifyCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to collaborate on this case.' });

  const targetDept = await Department.findById(departmentId);
  if (!targetDept) return res.status(404).json({ message: 'Target department not found.' });

  if (caseDoc.isConfidential && !targetDept.isConfidentialUnit) {
    return res.status(403).json({
      message: 'Confidential counselling cases cannot be referred to non-confidential departments.',
    });
  }

  if (
    String(caseDoc.primaryDepartment) !== String(targetDept._id) &&
    !caseDoc.secondaryDepartments.some((d) => String(d) === String(targetDept._id))
  ) {
    caseDoc.secondaryDepartments.push(targetDept._id);
  }
  caseDoc.status = 'Waiting for Another Department';
  await caseDoc.save();

  const assignment = await CaseAssignment.create({
    case: caseDoc._id,
    department: targetDept._id,
    assignedTo: assignedToId || null,
    assignedBy: req.user._id,
    roleInCase,
    status: 'pending',
    instructions: instructions || '',
  });

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || caseDoc.primaryDepartment,
    action: 'Department Collaboration Requested',
    newValue: targetDept.name,
    details: instructions || `Requested ${roleInCase} assistance from ${targetDept.name}.`,
    visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  await notifyDepartmentStaff(
    targetDept._id,
    {
      title: `Assistance Requested: ${caseDoc.caseId}`,
      message: `${req.user.name} requested ${targetDept.name} collaboration on "${caseDoc.title}".`,
      type: 'department_assistance',
      relatedCase: caseDoc._id,
      actionUrl: `/cases/${caseDoc._id}`,
    },
    req.user._id
  );

  res.status(201).json({
    message: `Collaboration request sent to ${targetDept.name}.`,
    assignment,
  });
};

/**
 * Link two related cases of the same student across departments.
 */
exports.linkRelatedCase = async (req, res) => {
  const { id } = req.params;
  const { targetCaseId, relationshipType = 'cross_department_dependency', note = '' } = req.body;

  const sourceCase = await Case.findById(id);
  const targetCase = await Case.findById(targetCaseId);

  if (!sourceCase || !targetCase) {
    return res.status(404).json({ message: 'Source or target case not found.' });
  }
  if (String(sourceCase._id) === String(targetCase._id)) {
    return res.status(400).json({ message: 'Cannot link a case to itself.' });
  }
  if (String(sourceCase.student) !== String(targetCase.student)) {
    return res.status(400).json({ message: 'Related cases must belong to the same student.' });
  }
  if (sourceCase.isConfidential || targetCase.isConfidential) {
    if (req.user.role !== ROLES.COUNSELLOR) {
      return res.status(403).json({ message: 'Cannot link confidential counselling cases across general departments.' });
    }
  }

  const link = await RelatedCase.create({
    sourceCase: sourceCase._id,
    targetCase: targetCase._id,
    student: sourceCase.student,
    relationshipType,
    note,
    createdBy: req.user._id,
  });

  await CaseHistory.create({
    case: sourceCase._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || sourceCase.primaryDepartment,
    action: 'Related Case Linked',
    newValue: targetCase.caseId,
    details: note || `Linked with ${targetCase.caseId} (${relationshipType}).`,
    visibility: 'all_authorized',
  });

  await notifyRelatedCaseTeams(
    sourceCase,
    req.user._id,
    `Case ${sourceCase.caseId} was linked to ${targetCase.caseId} for coordinated support.`
  );

  res.status(201).json({ message: 'Cases linked successfully.', link });
};

exports.submitFeedback = async (req, res) => {
  const { id } = req.params;
  const { rating, resolutionSpeedRating, staffHelpfulnessRating, comments, wouldRecommend } = req.body;

  const caseDoc = await Case.findById(id);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });
  if (String(caseDoc.student) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Only the case owner can submit feedback.' });
  }
  if (!['Resolved', 'Closed'].includes(caseDoc.status)) {
    return res.status(400).json({ message: 'Feedback can only be submitted after a case is Resolved or Closed.' });
  }

  const feedback = await Feedback.findOneAndUpdate(
    { case: caseDoc._id },
    {
      case: caseDoc._id,
      student: req.user._id,
      rating: Number(rating),
      resolutionSpeedRating: Number(resolutionSpeedRating) || Number(rating),
      staffHelpfulnessRating: Number(staffHelpfulnessRating) || Number(rating),
      comments: comments || '',
      wouldRecommend: wouldRecommend !== false,
    },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(201).json({ message: 'Thank you for your feedback!', feedback });
};
