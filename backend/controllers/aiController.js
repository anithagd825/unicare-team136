const Case = require('../models/Case');
const CaseHistory = require('../models/CaseHistory');
const CaseAssignment = require('../models/CaseAssignment');
const Department = require('../models/Department');
const FAQ = require('../models/FAQ');
const aiService = require('../services/aiService');
const { getPredictiveMonitoring } = require('../services/analyticsService');
const { canViewCase } = require('../middleware/rbac');
const { ROLES } = require('../config/constants');

exports.classify = async (req, res) => {
  const { title = '', description = '' } = req.body;
  const result = await aiService.classifyCase(title, description);

  // Match department ObjectId from database
  const departments = await Department.find({ isActive: true }).select('name code');
  const matchedDept = departments.find((d) => d.code === result.suggestedDepartmentCode);

  res.json({
    ...result,
    suggestedDepartmentId: matchedDept?._id || null,
    suggestedDepartmentName: matchedDept?.name || result.suggestedDepartmentName,
  });
};

exports.detectPriority = async (req, res) => {
  const { title = '', description = '', category = '' } = req.body;
  const result = await aiService.detectPriority(title, description, category);
  res.json(result);
};

exports.assistantChat = async (req, res) => {
  const { question } = req.body;
  if (!question || !question.trim()) {
    return res.status(400).json({ message: 'Please enter a question.' });
  }
  const [faqs, departments] = await Promise.all([
    FAQ.find({ isPublished: true }).select('question answer category keywords'),
    Department.find({ isActive: true }).select('name code categoriesHandled'),
  ]);
  // Privacy guard: assistant never receives or reads private student records
  const response = await aiService.assistantChat(question, faqs, departments);
  res.json(response);
};

exports.summarizeCase = async (req, res) => {
  const { caseId } = req.params;
  const caseDoc = await Case.findById(caseId)
    .populate('primaryDepartment', 'name code')
    .populate('secondaryDepartments', 'name code');
  if (!caseDoc) return res.status(404).json({ message: 'Case not found.' });

  const allowed = await canViewCase(req.user, caseDoc);
  if (!allowed) return res.status(403).json({ message: 'Not authorized to summarize this case.' });

  let historyFilter = { case: caseDoc._id };
  if (req.user.role === ROLES.STUDENT) {
    historyFilter.visibility = 'all_authorized';
  } else if (req.user.role !== ROLES.COUNSELLOR) {
    historyFilter.visibility = { $ne: 'counsellor_only' };
  }

  const [historyList, assignments] = await Promise.all([
    CaseHistory.find(historyFilter).sort({ createdAt: 1 }),
    CaseAssignment.find({ case: caseDoc._id }).populate('department', 'name'),
  ]);

  const summary = await aiService.summarizeCase(caseDoc, historyList, assignments);
  caseDoc.aiMetadata = {
    ...(caseDoc.aiMetadata || {}),
    summary: `${summary.mainProblem} | ${summary.currentProgress}`,
    lastAnalyzedAt: new Date(),
  };
  await caseDoc.save();

  res.json(summary);
};

exports.predictiveMonitoring = async (req, res) => {
  const userDeptId = req.user.department?._id || req.user.department || null;
  const filter = { isConfidential: false };
  if (req.user.role === ROLES.HOD && userDeptId) {
    filter.primaryDepartment = userDeptId;
  }
  const result = await getPredictiveMonitoring(filter);
  res.json(result);
};

exports.recommendDepartment = async (req, res) => {
  const { title = '', description = '', category = '' } = req.body;
  const classification = await aiService.classifyCase(title || category, description);
  const departments = await Department.find({ isActive: true }).select('name code slaHours');

  const primary = departments.find((d) => d.code === classification.suggestedDepartmentCode) || departments[0];
  const secondary = (classification.secondaryDepartments || [])
    .map((s) => {
      const dept = departments.find((d) => d.code === s.departmentCode);
      return dept ? { departmentId: dept._id, name: dept.name, code: dept.code, reason: s.reason } : null;
    })
    .filter(Boolean);

  res.json({
    primaryRecommendation: primary
      ? { departmentId: primary._id, name: primary.name, code: primary.code }
      : null,
    secondaryRecommendations: secondary,
    rationale: classification.confidenceNote,
    provider: classification.provider,
  });
};

exports.status = async (req, res) => {
  res.json(aiService.getAiStatus());
};
