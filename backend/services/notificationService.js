const Notification = require('../models/Notification');
const RelatedCase = require('../models/RelatedCase');
const User = require('../models/User');
const { ROLES } = require('../config/constants');

async function createNotification({ recipient, title, message, type = 'system', relatedCase = null, actionUrl = '' }) {
  if (!recipient) return null;
  return Notification.create({
    recipient,
    title,
    message,
    type,
    relatedCase,
    actionUrl,
  });
}

async function notifyMany(recipients, payload) {
  const uniqueIds = [...new Set(recipients.filter(Boolean).map((id) => String(id)))];
  if (uniqueIds.length === 0) return [];
  const docs = uniqueIds.map((recipient) => ({
    recipient,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'system',
    relatedCase: payload.relatedCase || null,
    actionUrl: payload.actionUrl || '',
  }));
  return Notification.insertMany(docs);
}

/**
 * Notify HODs and staff of a department when a case arrives or updates.
 */
async function notifyDepartmentStaff(departmentId, payload, excludeUserId = null) {
  if (!departmentId) return;
  const users = await User.find({
    department: departmentId,
    isActive: true,
    role: { $in: [ROLES.HOD, ROLES.FACULTY, ROLES.ADMINISTRATION, ROLES.COUNSELLOR] },
  }).select('_id');

  const recipients = users
    .map((u) => String(u._id))
    .filter((id) => id !== String(excludeUserId || ''));

  await notifyMany(recipients, payload);
}

/**
 * When a case is updated, notify other departments collaborating on linked/related
 * non-confidential cases so joined-up coordination stays synchronized.
 */
async function notifyRelatedCaseTeams(caseDoc, actorId, summaryMessage) {
  if (!caseDoc || caseDoc.isConfidential) return;

  const links = await RelatedCase.find({
    $or: [{ sourceCase: caseDoc._id }, { targetCase: caseDoc._id }],
  }).populate({
    path: 'sourceCase targetCase',
    select: 'caseId assignedStaff primaryDepartment isConfidential',
  });

  const targetUserIds = new Set();
  const targetDeptIds = new Set();

  for (const link of links) {
    const otherCase =
      String(link.sourceCase?._id) === String(caseDoc._id) ? link.targetCase : link.sourceCase;
    if (!otherCase || otherCase.isConfidential) continue;
    if (otherCase.assignedStaff) targetUserIds.add(String(otherCase.assignedStaff));
    if (otherCase.primaryDepartment) targetDeptIds.add(String(otherCase.primaryDepartment));
  }

  for (const deptId of targetDeptIds) {
    if (String(deptId) !== String(caseDoc.primaryDepartment)) {
      const hods = await User.find({ department: deptId, role: ROLES.HOD, isActive: true }).select('_id');
      hods.forEach((h) => targetUserIds.add(String(h._id)));
    }
  }

  targetUserIds.delete(String(actorId || ''));
  if (targetUserIds.size > 0) {
    await notifyMany([...targetUserIds], {
      title: `Related Case Updated: ${caseDoc.caseId}`,
      message: summaryMessage,
      type: 'related_case_updated',
      relatedCase: caseDoc._id,
      actionUrl: `/cases/${caseDoc._id}`,
    });
  }
}

module.exports = {
  createNotification,
  notifyMany,
  notifyDepartmentStaff,
  notifyRelatedCaseTeams,
};
