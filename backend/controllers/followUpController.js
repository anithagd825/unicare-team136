const FollowUp = require('../models/FollowUp');
const Case = require('../models/Case');
const CaseHistory = require('../models/CaseHistory');
const { canModifyCase } = require('../middleware/rbac');
const { ROLES } = require('../config/constants');
const { createNotification } = require('../services/notificationService');

exports.listFollowUps = async (req, res) => {
  const user = req.user;
  const filter = {};

  if (user.role === ROLES.STUDENT) {
    filter.student = user._id;
  } else if (user.role === ROLES.COUNSELLOR) {
    filter.$or = [{ assignedTo: user._id }, { isConfidential: true }];
  } else if (user.role === ROLES.PRINCIPAL) {
    filter.isConfidential = false;
  } else {
    filter.isConfidential = false;
    filter.$or = [{ assignedTo: user._id }, { scheduledBy: user._id }];
  }

  if (req.query.status) filter.status = req.query.status;

  const followUps = await FollowUp.find(filter)
    .populate('case', 'caseId title status priority isConfidential')
    .populate('student', 'name email')
    .populate('assignedTo', 'name role')
    .sort({ scheduledFor: 1 });

  res.json({ followUps });
};

exports.createFollowUp = async (req, res) => {
  const { caseId, scheduledFor, topic, mode = 'portal_response', notes = '', assignedToId } = req.body;

  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canModifyCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to schedule follow-up.' });

  const followUp = await FollowUp.create({
    case: caseDoc._id,
    scheduledBy: req.user._id,
    assignedTo: assignedToId || caseDoc.assignedStaff || req.user._id,
    student: caseDoc.student,
    scheduledFor: new Date(scheduledFor),
    topic,
    mode,
    notes,
    isConfidential: caseDoc.isConfidential,
  });

  await CaseHistory.create({
    case: caseDoc._id,
    actor: req.user._id,
    actorRole: req.user.role,
    department: req.user.department?._id || caseDoc.primaryDepartment,
    action: 'Follow-Up Scheduled',
    newValue: new Date(scheduledFor).toISOString().split('T')[0],
    details: `${topic} (${mode})`,
    visibility: caseDoc.isConfidential ? 'counsellor_only' : 'all_authorized',
  });

  await createNotification({
    recipient: caseDoc.student,
    title: `Follow-Up Scheduled: ${caseDoc.caseId}`,
    message: `A follow-up (${topic}) is scheduled for ${new Date(scheduledFor).toLocaleString()}.`,
    type: 'followup_scheduled',
    relatedCase: caseDoc._id,
    actionUrl: `/cases/${caseDoc._id}`,
  });

  const populated = await FollowUp.findById(followUp._id)
    .populate('case', 'caseId title')
    .populate('student', 'name email')
    .populate('assignedTo', 'name role');

  res.status(201).json({ message: 'Follow-up scheduled.', followUp: populated });
};

exports.updateFollowUp = async (req, res) => {
  const { id } = req.params;
  const { status, notes, scheduledFor } = req.body;

  const followUp = await FollowUp.findById(id);
  if (!followUp) return res.status(404).json({ message: 'Follow-up not found.' });

  if (followUp.isConfidential && req.user.role !== ROLES.COUNSELLOR) {
    return res.status(403).json({ message: 'Confidential follow-up access denied.' });
  }

  if (status) followUp.status = status;
  if (notes !== undefined) followUp.notes = notes;
  if (scheduledFor) followUp.scheduledFor = new Date(scheduledFor);
  await followUp.save();

  res.json({ message: 'Follow-up updated.', followUp });
};
