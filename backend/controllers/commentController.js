const Case = require('../models/Case');
const CaseComment = require('../models/CaseComment');
const CaseHistory = require('../models/CaseHistory');
const { canViewCase } = require('../middleware/rbac');
const { ROLES, COMMENT_VISIBILITY } = require('../config/constants');
const { createNotification, notifyRelatedCaseTeams } = require('../services/notificationService');

exports.addComment = async (req, res) => {
  const { caseId } = req.params;
  const { content, visibility = COMMENT_VISIBILITY.PUBLIC_STUDENT, isFollowUpQuestion = false } = req.body;

  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canViewCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to comment on this case.' });

  let resolvedVisibility = visibility;
  if (req.user.role === ROLES.STUDENT) {
    resolvedVisibility = COMMENT_VISIBILITY.PUBLIC_STUDENT;
  } else if (
    visibility === COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL &&
    req.user.role !== ROLES.COUNSELLOR
  ) {
    return res.status(403).json({ message: 'Only Student Counsellors can create confidential notes.' });
  }

  const comment = await CaseComment.create({
    case: caseDoc._id,
    author: req.user._id,
    authorRole: req.user.role,
    department: req.user.department?._id || req.user.department || null,
    content,
    visibility: resolvedVisibility,
    isFollowUpQuestion: Boolean(isFollowUpQuestion),
  });

  // Update case status automatically when student responds to follow-up or staff asks follow-up question
  if (req.user.role === ROLES.STUDENT && caseDoc.status === 'Waiting for Student') {
    caseDoc.status = 'In Progress';
    await caseDoc.save();
  } else if (isFollowUpQuestion && req.user.role !== ROLES.STUDENT) {
    caseDoc.status = 'Waiting for Student';
    await caseDoc.save();
  }

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || req.user.department || null,
    action:
      resolvedVisibility === COMMENT_VISIBILITY.INTERNAL_TEAM
        ? 'Internal Team Note Added'
        : resolvedVisibility === COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL
        ? 'Confidential Note Logged'
        : isFollowUpQuestion
        ? 'Follow-up Question Sent'
        : 'Comment Added',
    details:
      resolvedVisibility === COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL
        ? 'Confidential record updated.'
        : content.slice(0, 120),
    visibility:
      resolvedVisibility === COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL
        ? 'counsellor_only'
        : resolvedVisibility === COMMENT_VISIBILITY.INTERNAL_TEAM
        ? 'internal_only'
        : 'all_authorized',
  });

  if (req.user.role !== ROLES.STUDENT && resolvedVisibility === COMMENT_VISIBILITY.PUBLIC_STUDENT) {
    await createNotification({
      recipient: caseDoc.student,
      title: isFollowUpQuestion
        ? `Response Needed: ${caseDoc.caseId}`
        : `New Reply on ${caseDoc.caseId}`,
      message: `${req.user.name} posted an update on your case.`,
      type: isFollowUpQuestion ? 'info_requested' : 'case_updated',
      relatedCase: caseDoc._id,
      actionUrl: `/cases/${caseDoc._id}`,
    });
  } else if (req.user.role === ROLES.STUDENT && caseDoc.assignedStaff) {
    await createNotification({
      recipient: caseDoc.assignedStaff,
      title: `Student Replied: ${caseDoc.caseId}`,
      message: `${req.user.name} added a comment on ${caseDoc.caseId}.`,
      type: 'case_updated',
      relatedCase: caseDoc._id,
      actionUrl: `/cases/${caseDoc._id}`,
    });
  }

  if (resolvedVisibility !== COMMENT_VISIBILITY.COUNSELLOR_CONFIDENTIAL) {
    await notifyRelatedCaseTeams(caseDoc, req.user._id, `New coordination activity on linked case ${caseDoc.caseId}.`);
  }

  const populated = await CaseComment.findById(comment._id)
    .populate('author', 'name role')
    .populate('department', 'name code');

  res.status(201).json({ message: 'Comment added.', comment: populated });
};
