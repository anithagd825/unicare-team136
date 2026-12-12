const { getDashboardAnalytics } = require('../services/analyticsService');
const Feedback = require('../models/Feedback');

exports.getDashboard = async (req, res) => {
  const data = await getDashboardAnalytics(req.user);
  res.json(data);
};

exports.getFeedbackSummary = async (req, res) => {
  const feedbacks = await Feedback.find()
    .populate({
      path: 'case',
      select: 'caseId title category primaryDepartment isConfidential',
      populate: { path: 'primaryDepartment', select: 'name code' },
    })
    .sort({ createdAt: -1 })
    .limit(30);

  const safeFeedbacks = feedbacks.filter((f) => f.case && !f.case.isConfidential);
  res.json({ feedbacks: safeFeedbacks });
};
