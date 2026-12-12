import SupportCase from '../models/SupportCase.js';
import { buildCaseScopeFilter } from '../middleware/roleMiddleware.js';

/**
 * GET /api/analytics/overview
 * Role-scoped analytics & KPIs for dashboards and reports.
 */
export async function getAnalyticsOverview(req, res, next) {
  try {
    const scopeFilter = buildCaseScopeFilter(req.user);

    const [
      totalCases,
      openCases,
      inProgressCases,
      escalatedCases,
      resolvedOrClosedCases,
      urgentCases,
      followUpsDue,
      byCategory,
      byStatus,
      byPriority,
      byTeam,
      resolutionStats,
      monthlyTrend,
    ] = await Promise.all([
      SupportCase.countDocuments(scopeFilter),
      SupportCase.countDocuments({
        $and: [scopeFilter, { status: { $in: ['Open', 'Assigned'] } }],
      }),
      SupportCase.countDocuments({
        $and: [scopeFilter, { status: { $in: ['In Progress', 'Awaiting Student'] } }],
      }),
      SupportCase.countDocuments({
        $and: [scopeFilter, { status: 'Escalated' }],
      }),
      SupportCase.countDocuments({
        $and: [scopeFilter, { status: { $in: ['Resolved', 'Closed'] } }],
      }),
      SupportCase.countDocuments({
        $and: [
          scopeFilter,
          { priority: 'Urgent', status: { $nin: ['Resolved', 'Closed'] } },
        ],
      }),
      SupportCase.countDocuments({
        $and: [
          scopeFilter,
          { followUpDate: { $ne: null }, status: { $nin: ['Resolved', 'Closed'] } },
        ],
      }),
      SupportCase.aggregate([
        { $match: scopeFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      SupportCase.aggregate([
        { $match: scopeFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      SupportCase.aggregate([
        { $match: scopeFilter },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      SupportCase.aggregate([
        { $match: scopeFilter },
        {
          $group: {
            _id: '$assignedTeam',
            total: { $sum: 1 },
            active: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 0, 1],
              },
            },
            resolved: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
              },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),
      SupportCase.aggregate([
        {
          $match: {
            $and: [scopeFilter, { resolvedAt: { $ne: null } }],
          },
        },
        {
          $project: {
            resolutionHours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
            studentRating: 1,
          },
        },
        {
          $group: {
            _id: null,
            avgResolutionHours: { $avg: '$resolutionHours' },
            avgRating: { $avg: '$studentRating' },
          },
        },
      ]),
      SupportCase.aggregate([
        { $match: scopeFilter },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            created: { $sum: 1 },
            resolved: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
              },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
    ]);

    const avgHours = resolutionStats[0]?.avgResolutionHours
      ? Number(resolutionStats[0].avgResolutionHours.toFixed(1))
      : 0;
    const avgRating = resolutionStats[0]?.avgRating
      ? Number(resolutionStats[0].avgRating.toFixed(2))
      : null;

    res.json({
      kpis: {
        totalCases,
        openCases,
        inProgressCases,
        escalatedCases,
        resolvedOrClosedCases,
        urgentCases,
        followUpsDue,
        avgResolutionHours: avgHours,
        avgStudentRating: avgRating,
      },
      byCategory: byCategory.map((item) => ({
        category: item._id,
        count: item.count,
      })),
      byStatus: byStatus.map((item) => ({
        status: item._id,
        count: item.count,
      })),
      byPriority: byPriority.map((item) => ({
        priority: item._id,
        count: item.count,
      })),
      byTeam: byTeam.map((item) => ({
        team: item._id,
        total: item.total,
        active: item.active,
        resolved: item.resolved,
      })),
      monthlyTrend: monthlyTrend.map((item) => ({
        period: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        created: item.created,
        resolved: item.resolved,
      })),
    });
  } catch (error) {
    next(error);
  }
}
