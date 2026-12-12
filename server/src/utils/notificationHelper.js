import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';

/**
 * Create notifications for a list of user IDs (excluding actorId).
 */
export async function notifyUsers({
  recipientIds = [],
  actorId = null,
  caseRef,
  caseId,
  type,
  title,
  message,
}) {
  const actorStr = actorId ? actorId.toString() : null;
  const uniqueIds = [
    ...new Set(
      recipientIds
        .filter(Boolean)
        .map((id) => id.toString())
        .filter((id) => id !== actorStr)
    ),
  ];

  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((recipient) => ({
    recipient,
    caseRef,
    caseId,
    type,
    title,
    message,
  }));

  return Notification.insertMany(docs);
}

/**
 * Notify all active members of a support team (and optionally the department HOD for non-confidential cases).
 */
export async function notifyTeamMembers({
  team,
  department = null,
  isConfidential = false,
  actorId = null,
  caseRef,
  caseId,
  type,
  title,
  message,
}) {
  const queryConditions = [{ supportTeam: team, isActive: true }];

  if (!isConfidential && department) {
    queryConditions.push({
      role: ROLES.HOD,
      department,
      isActive: true,
    });
  }

  const users = await User.find({ $or: queryConditions }).select('_id');
  const recipientIds = users.map((u) => u._id);

  return notifyUsers({
    recipientIds,
    actorId,
    caseRef,
    caseId,
    type,
    title,
    message,
  });
}
