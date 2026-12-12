import SupportCase from '../models/SupportCase.js';
import CaseComment from '../models/CaseComment.js';
import CaseActivity from '../models/CaseActivity.js';
import User from '../models/User.js';
import {
  ASSIGNABLE_TEAMS,
  CASE_PRIORITIES,
  CASE_STATUSES,
  ROLES,
} from '../config/constants.js';
import {
  buildCaseScopeFilter,
  canUserAccessCase,
} from '../middleware/roleMiddleware.js';
import { generateCaseId } from '../utils/generateCaseId.js';
import {
  calculateSlaDueDate,
  getDefaultTeamForCategory,
  isCategoryConfidential,
} from '../utils/routingRules.js';
import { notifyTeamMembers, notifyUsers } from '../utils/notificationHelper.js';

/**
 * POST /api/cases
 * Raise a new support case with automatic ID generation and team routing.
 */
export async function createCase(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      priority = 'Medium',
      department,
      studentId,
    } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        message: 'Title, description, and category are required',
      });
    }

    let targetStudent = req.user;
    if (req.user.role !== ROLES.STUDENT && studentId) {
      const foundStudent = await User.findById(studentId);
      if (!foundStudent) {
        return res.status(404).json({ message: 'Target student not found' });
      }
      targetStudent = foundStudent;
    }

    const caseId = await generateCaseId();
    const assignedTeam = getDefaultTeamForCategory(category);
    const isConfidential = isCategoryConfidential(category);
    const slaDueDate = calculateSlaDueDate(priority);
    const caseDepartment =
      department?.trim() || targetStudent.department || 'Computer Science';

    const newCase = await SupportCase.create({
      caseId,
      student: targetStudent._id,
      createdBy: req.user._id,
      department: caseDepartment,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      status: 'Open',
      assignedTeam,
      involvedTeams: [assignedTeam],
      isConfidential,
      slaDueDate,
    });

    await CaseActivity.create({
      caseRef: newCase._id,
      actor: req.user._id,
      actionType: 'CASE_CREATED',
      summary: `Case ${caseId} raised under "${category}" and routed to ${assignedTeam.replace('_', ' ')} team`,
      metadata: {
        category,
        priority,
        assignedTeam,
        isConfidential,
      },
    });

    await notifyTeamMembers({
      team: assignedTeam,
      department: caseDepartment,
      isConfidential,
      actorId: req.user._id,
      caseRef: newCase._id,
      caseId,
      type: 'CASE_CREATED',
      title: `New ${priority} Case: ${caseId}`,
      message: `${targetStudent.name} raised "${newCase.title}" (${category})`,
    });

    const populated = await SupportCase.findById(newCase._id)
      .populate('student', 'name email studentId department yearOrSemester')
      .populate('assignedTo', 'name email role supportTeam');

    res.status(201).json({ case: populated });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/cases
 * List cases scoped by role, confidentiality, and query filters.
 */
export async function getCases(req, res, next) {
  try {
    const {
      status,
      priority,
      category,
      assignedTeam,
      department,
      view,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const scopeFilter = buildCaseScopeFilter(req.user);
    const andConditions = [scopeFilter];

    if (status) andConditions.push({ status });
    if (priority) andConditions.push({ priority });
    if (category) andConditions.push({ category });
    if (assignedTeam) {
      andConditions.push({
        $or: [{ assignedTeam }, { involvedTeams: assignedTeam }],
      });
    }
    if (department) andConditions.push({ department });

    if (view === 'assigned_to_me') {
      andConditions.push({ assignedTo: req.user._id });
    } else if (view === 'unassigned') {
      andConditions.push({
        assignedTo: null,
        status: { $nin: ['Resolved', 'Closed'] },
      });
    } else if (view === 'escalated') {
      andConditions.push({ status: 'Escalated' });
    } else if (view === 'followup_due') {
      andConditions.push({
        followUpDate: { $ne: null },
        status: { $nin: ['Resolved', 'Closed'] },
      });
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      andConditions.push({
        $or: [{ caseId: regex }, { title: regex }, { category: regex }],
      });
    }

    const finalFilter =
      andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * pageSize;

    const [cases, total] = await Promise.all([
      SupportCase.find(finalFilter)
        .populate('student', 'name email studentId department yearOrSemester')
        .populate('assignedTo', 'name email role supportTeam')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      SupportCase.countDocuments(finalFilter),
    ]);

    res.json({
      cases,
      pagination: {
        total,
        page: pageNum,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/cases/:id
 * Fetch case details, role-filtered comments, and shared audit timeline.
 */
export async function getCaseById(req, res, next) {
  try {
    const supportCase = await SupportCase.findById(req.params.id)
      .populate('student', 'name email studentId department yearOrSemester phone')
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role supportTeam department')
      .populate('resolvedBy', 'name email role');

    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }

    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({
        message: 'You are not authorized to view this support case',
      });
    }

    const commentQuery = { caseRef: supportCase._id };
    if (req.user.role === ROLES.STUDENT) {
      commentQuery.visibility = 'public';
    }

    const [comments, activities] = await Promise.all([
      CaseComment.find(commentQuery)
        .populate('author', 'name email role supportTeam')
        .sort({ createdAt: 1 }),
      CaseActivity.find({ caseRef: supportCase._id })
        .populate('actor', 'name role')
        .sort({ createdAt: 1 }),
    ]);

    res.json({
      case: supportCase,
      comments,
      activities,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/cases/:id/assign
 * Assign primary team, specific handler, and loop in collaborating teams.
 */
export async function assignCase(req, res, next) {
  try {
    const { assignedTeam, assignedTo, involvedTeams } = req.body;
    const supportCase = await SupportCase.findById(req.params.id);

    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }
    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({ message: 'Not authorized to manage this case' });
    }

    const changes = [];

    if (assignedTeam && ASSIGNABLE_TEAMS.includes(assignedTeam)) {
      if (supportCase.assignedTeam !== assignedTeam) {
        changes.push(`primary team changed to ${assignedTeam.replace('_', ' ')}`);
        supportCase.assignedTeam = assignedTeam;
      }
      if (!supportCase.involvedTeams.includes(assignedTeam)) {
        supportCase.involvedTeams.push(assignedTeam);
      }
    }

    if (Array.isArray(involvedTeams)) {
      const validTeams = involvedTeams.filter((t) => ASSIGNABLE_TEAMS.includes(t));
      const merged = Array.from(
        new Set([supportCase.assignedTeam, ...validTeams])
      );
      supportCase.involvedTeams = merged;
      changes.push(`collaborating teams updated (${merged.join(', ')})`);
    }

    let newAssignee = null;
    if (assignedTo !== undefined) {
      if (assignedTo === null || assignedTo === '') {
        supportCase.assignedTo = null;
        changes.push('unassigned individual owner');
      } else {
        newAssignee = await User.findById(assignedTo);
        if (!newAssignee || newAssignee.role === ROLES.STUDENT) {
          return res
            .status(400)
            .json({ message: 'Assignee must be an active staff member' });
        }
        supportCase.assignedTo = newAssignee._id;
        changes.push(`assigned to ${newAssignee.name}`);

        if (supportCase.status === 'Open') {
          supportCase.status = 'Assigned';
        }
      }
    }

    await supportCase.save();

    if (changes.length > 0) {
      await CaseActivity.create({
        caseRef: supportCase._id,
        actor: req.user._id,
        actionType: 'ASSIGNED',
        summary: `Case updated: ${changes.join('; ')}`,
        metadata: {
          assignedTeam: supportCase.assignedTeam,
          assignedTo: supportCase.assignedTo,
          involvedTeams: supportCase.involvedTeams,
        },
      });
    }

    if (newAssignee) {
      await notifyUsers({
        recipientIds: [newAssignee._id],
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'CASE_ASSIGNED',
        title: `Case Assigned: ${supportCase.caseId}`,
        message: `${req.user.name} assigned "${supportCase.title}" to you.`,
      });
    }

    const updated = await SupportCase.findById(supportCase._id)
      .populate('student', 'name email studentId department yearOrSemester')
      .populate('assignedTo', 'name email role supportTeam department');

    res.json({ case: updated });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/cases/:id/status
 * Update status, escalate, resolve with summary, or formally close a case.
 */
export async function updateCaseStatus(req, res, next) {
  try {
    const { status, resolutionSummary, escalationNote } = req.body;

    if (!status || !CASE_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Valid case status is required' });
    }

    const supportCase = await SupportCase.findById(req.params.id);
    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }
    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({ message: 'Not authorized to update this case' });
    }

    const previousStatus = supportCase.status;
    supportCase.status = status;

    let actionType = 'STATUS_CHANGED';
    let summary = `Status changed from "${previousStatus}" to "${status}"`;

    if (status === 'Escalated') {
      actionType = 'ESCALATED';
      if (!supportCase.involvedTeams.includes('executive')) {
        supportCase.involvedTeams.push('executive');
      }
      summary = `Case escalated from "${previousStatus}"${
        escalationNote ? `: ${escalationNote}` : ''
      }`;
    } else if (status === 'Resolved') {
      if (!resolutionSummary && !supportCase.resolutionSummary) {
        return res.status(400).json({
          message: 'Please provide a resolution summary when resolving a case',
        });
      }
      if (resolutionSummary) {
        supportCase.resolutionSummary = resolutionSummary.trim();
      }
      supportCase.resolvedBy = req.user._id;
      supportCase.resolvedAt = new Date();
      actionType = 'RESOLVED';
      summary = `Case marked Resolved by ${req.user.name}`;
    } else if (status === 'Closed') {
      if (resolutionSummary) {
        supportCase.resolutionSummary = resolutionSummary.trim();
      }
      if (!supportCase.resolvedAt) {
        supportCase.resolvedAt = new Date();
        supportCase.resolvedBy = req.user._id;
      }
      supportCase.closedAt = new Date();
      actionType = 'CLOSED';
      summary = `Case formally closed by ${req.user.name}`;
    }

    await supportCase.save();

    await CaseActivity.create({
      caseRef: supportCase._id,
      actor: req.user._id,
      actionType,
      summary,
      metadata: { from: previousStatus, to: status },
    });

    // Notify student & assignee
    await notifyUsers({
      recipientIds: [supportCase.student, supportCase.assignedTo],
      actorId: req.user._id,
      caseRef: supportCase._id,
      caseId: supportCase.caseId,
      type: status === 'Resolved' ? 'CASE_RESOLVED' : status === 'Escalated' ? 'ESCALATION' : 'STATUS_UPDATE',
      title: `${supportCase.caseId} is now ${status}`,
      message: summary,
    });

    if (status === 'Escalated') {
      await notifyTeamMembers({
        team: 'executive',
        isConfidential: supportCase.isConfidential,
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'ESCALATION',
        title: `Escalated Case: ${supportCase.caseId}`,
        message: `${req.user.name} escalated "${supportCase.title}"`,
      });
    }

    const updated = await SupportCase.findById(supportCase._id)
      .populate('student', 'name email studentId department yearOrSemester')
      .populate('assignedTo', 'name email role supportTeam department')
      .populate('resolvedBy', 'name email role');

    res.json({ case: updated });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/cases/:id/priority
 * Adjust priority and recalculate SLA target.
 */
export async function updateCasePriority(req, res, next) {
  try {
    const { priority } = req.body;
    if (!priority || !CASE_PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Valid priority is required' });
    }

    const supportCase = await SupportCase.findById(req.params.id);
    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }
    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({ message: 'Not authorized to update this case' });
    }

    const previousPriority = supportCase.priority;
    supportCase.priority = priority;
    supportCase.slaDueDate = calculateSlaDueDate(priority, supportCase.createdAt);
    await supportCase.save();

    await CaseActivity.create({
      caseRef: supportCase._id,
      actor: req.user._id,
      actionType: 'PRIORITY_CHANGED',
      summary: `Priority changed from "${previousPriority}" to "${priority}"`,
      metadata: { from: previousPriority, to: priority },
    });

    res.json({ case: supportCase });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/cases/:id/followup
 * Schedule or update a follow-up date and reminder note.
 */
export async function scheduleFollowUp(req, res, next) {
  try {
    const { followUpDate, followUpNote } = req.body;
    const supportCase = await SupportCase.findById(req.params.id);

    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }
    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({ message: 'Not authorized to manage this case' });
    }

    supportCase.followUpDate = followUpDate ? new Date(followUpDate) : null;
    supportCase.followUpNote = followUpNote?.trim() || '';
    await supportCase.save();

    const dateLabel = supportCase.followUpDate
      ? supportCase.followUpDate.toISOString().split('T')[0]
      : 'cleared';

    await CaseActivity.create({
      caseRef: supportCase._id,
      actor: req.user._id,
      actionType: 'FOLLOWUP_SCHEDULED',
      summary: supportCase.followUpDate
        ? `Follow-up scheduled for ${dateLabel}${
            supportCase.followUpNote ? ` (${supportCase.followUpNote})` : ''
          }`
        : 'Follow-up schedule cleared',
      metadata: {
        followUpDate: supportCase.followUpDate,
        followUpNote: supportCase.followUpNote,
      },
    });

    if (supportCase.followUpDate) {
      await notifyUsers({
        recipientIds: [supportCase.student, supportCase.assignedTo],
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'FOLLOWUP_DUE',
        title: `Follow-up Scheduled: ${supportCase.caseId}`,
        message: `Follow-up set for ${dateLabel}: ${
          supportCase.followUpNote || supportCase.title
        }`,
      });
    }

    res.json({ case: supportCase });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/cases/:id/feedback
 * Allows the student owner to submit rating/feedback & close, or reopen a resolved case.
 */
export async function submitStudentFeedback(req, res, next) {
  try {
    const { action = 'close', rating, feedback } = req.body;
    const supportCase = await SupportCase.findById(req.params.id);

    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }

    if (supportCase.student.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Only the student who raised this case can submit feedback' });
    }

    if (action === 'reopen') {
      if (!['Resolved', 'Closed'].includes(supportCase.status)) {
        return res
          .status(400)
          .json({ message: 'Only Resolved or Closed cases can be reopened' });
      }
      supportCase.status = 'In Progress';
      supportCase.closedAt = null;
      await supportCase.save();

      await CaseActivity.create({
        caseRef: supportCase._id,
        actor: req.user._id,
        actionType: 'REOPENED',
        summary: `Case reopened by student${feedback ? `: ${feedback}` : ''}`,
      });

      await notifyUsers({
        recipientIds: [supportCase.assignedTo],
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'STATUS_UPDATE',
        title: `Case Reopened: ${supportCase.caseId}`,
        message: `${req.user.name} reopened "${supportCase.title}"`,
      });

      return res.json({ case: supportCase });
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5' });
      }
      supportCase.studentRating = numericRating;
    }

    if (feedback !== undefined) {
      supportCase.studentFeedback = feedback.trim();
    }

    if (supportCase.status === 'Resolved') {
      supportCase.status = 'Closed';
      supportCase.closedAt = new Date();

      await CaseActivity.create({
        caseRef: supportCase._id,
        actor: req.user._id,
        actionType: 'CLOSED',
        summary: `Student confirmed resolution and closed the case${
          supportCase.studentRating ? ` (${supportCase.studentRating}/5)` : ''
        }`,
      });
    }

    await supportCase.save();
    res.json({ case: supportCase });
  } catch (error) {
    next(error);
  }
}
