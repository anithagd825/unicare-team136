import SupportCase from '../models/SupportCase.js';
import CaseComment from '../models/CaseComment.js';
import { ASSIGNABLE_TEAMS, ROLES } from '../config/constants.js';
import { canUserAccessCase } from '../middleware/roleMiddleware.js';
import { notifyTeamMembers, notifyUsers } from '../utils/notificationHelper.js';

/**
 * POST /api/cases/:id/comments
 * Post either a public reply (student + staff) or an internal team note (staff only).
 */
export async function addComment(req, res, next) {
  try {
    const { message, visibility = 'public', mentionedTeams = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Comment message is required' });
    }

    const supportCase = await SupportCase.findById(req.params.id);
    if (!supportCase) {
      return res.status(404).json({ message: 'Support case not found' });
    }

    if (!canUserAccessCase(req.user, supportCase)) {
      return res.status(403).json({ message: 'Not authorized to comment on this case' });
    }

    // Students can ONLY post public replies
    const finalVisibility =
      req.user.role === ROLES.STUDENT ? 'public' : visibility === 'internal' ? 'internal' : 'public';

    const validMentionedTeams = Array.isArray(mentionedTeams)
      ? mentionedTeams.filter((t) => ASSIGNABLE_TEAMS.includes(t))
      : [];

    const comment = await CaseComment.create({
      caseRef: supportCase._id,
      author: req.user._id,
      authorRole: req.user.role,
      visibility: finalVisibility,
      message: message.trim(),
      mentionedTeams: finalVisibility === 'internal' ? validMentionedTeams : [],
    });

    // Loop in mentioned teams automatically on internal notes for joined-up resolution
    if (finalVisibility === 'internal' && validMentionedTeams.length > 0) {
      const mergedTeams = Array.from(
        new Set([...supportCase.involvedTeams, ...validMentionedTeams])
      );
      supportCase.involvedTeams = mergedTeams;
      await supportCase.save();

      for (const team of validMentionedTeams) {
        await notifyTeamMembers({
          team,
          department: supportCase.department,
          isConfidential: supportCase.isConfidential,
          actorId: req.user._id,
          caseRef: supportCase._id,
          caseId: supportCase.caseId,
          type: 'INTERNAL_NOTE',
          title: `Team Mentioned on ${supportCase.caseId}`,
          message: `${req.user.name} tagged ${team.replace('_', ' ')} in an internal note`,
        });
      }
    }

    if (finalVisibility === 'public') {
      const recipients =
        req.user.role === ROLES.STUDENT
          ? [supportCase.assignedTo]
          : [supportCase.student];

      await notifyUsers({
        recipientIds: recipients,
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'NEW_REPLY',
        title: `New Reply on ${supportCase.caseId}`,
        message: `${req.user.name}: ${message.trim().slice(0, 100)}`,
      });
    } else {
      await notifyUsers({
        recipientIds: [supportCase.assignedTo],
        actorId: req.user._id,
        caseRef: supportCase._id,
        caseId: supportCase.caseId,
        type: 'INTERNAL_NOTE',
        title: `Internal Note on ${supportCase.caseId}`,
        message: `${req.user.name} added an internal team note`,
      });
    }

    const populated = await CaseComment.findById(comment._id).populate(
      'author',
      'name email role supportTeam'
    );

    res.status(201).json({ comment: populated });
  } catch (error) {
    next(error);
  }
}
