/**
 * Deterministic, transparent rule-based fallback engine for UniCare AI features.
 * Used automatically when neither an external LLM API key nor the Python AI service is available.
 */

const CATEGORY_RULES = [
  {
    category: 'Mental Wellbeing Support',
    departmentCode: 'COUNSEL',
    departmentName: 'Student Counselling & Wellbeing',
    priority: 'High',
    requiresHumanReview: true,
    keywords: ['anxiety', 'stress', 'depressed', 'depression', 'panic', 'mental', 'wellbeing', 'counsel', 'overwhelmed', 'crisis', 'lonely', 'sleep', 'burnout', 'self-harm', 'suicidal'],
  },
  {
    category: 'Personal Support',
    departmentCode: 'COUNSEL',
    departmentName: 'Student Counselling & Wellbeing',
    priority: 'High',
    requiresHumanReview: true,
    keywords: ['harassment', 'bullying', 'family emergency', 'personal', 'bereavement', 'safety', 'accommodation support', 'confidential'],
  },
  {
    category: 'Fee and Scholarship Issues',
    departmentCode: 'ADMIN',
    departmentName: 'Administration & Finance',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['fee', 'tuition', 'scholarship', 'refund', 'payment', 'receipt', 'challan', 'financial', 'dues', 'stipend', 'bursary', 'invoice', 'installment'],
  },
  {
    category: 'Attendance Problems',
    departmentCode: 'ACAD',
    departmentName: 'Academic Affairs',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['attendance', 'absent', 'medical leave', 'shortage', 'condonation', 'percentage', 'detained', 'classes missed', 'biometric'],
  },
  {
    category: 'Examination Issues',
    departmentCode: 'EXAM',
    departmentName: 'Examination Cell',
    priority: 'High',
    requiresHumanReview: false,
    keywords: ['exam', 'hall ticket', 'admit card', 'revaluation', 'grade', 'marks', 'transcript', 'backlog', 'supplementary', 'result', 'assessment'],
  },
  {
    category: 'Hostel Issues',
    departmentCode: 'HOSTEL',
    departmentName: 'Hostel & Residential Life',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['hostel', 'room', 'dorm', 'mess', 'water', 'warden', 'roommate', 'electricity', 'laundry', 'accommodation', 'curfew'],
  },
  {
    category: 'Transport Issues',
    departmentCode: 'TRANS',
    departmentName: 'Campus Transport',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['bus', 'transport', 'shuttle', 'route', 'pass', 'driver', 'pickup', 'commute'],
  },
  {
    category: 'Technical Issues',
    departmentCode: 'IT',
    departmentName: 'IT & Digital Services',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['wifi', 'portal', 'lms', 'login', 'password', 'email', 'server', 'projector', 'lab computer', 'network', 'software'],
  },
  {
    category: 'Academic Issues',
    departmentCode: 'ACAD',
    departmentName: 'Academic Affairs',
    priority: 'Medium',
    requiresHumanReview: false,
    keywords: ['syllabus', 'faculty', 'timetable', 'course', 'registration', 'credits', 'assignment', 'project', 'mentor', 'advisor', 'elective'],
  },
];

const URGENCY_SIGNALS = [
  { term: 'deadline today', weight: 3 },
  { term: 'tomorrow', weight: 2 },
  { term: 'urgent', weight: 2 },
  { term: 'immediately', weight: 2 },
  { term: 'blocked', weight: 2 },
  { term: 'hall ticket', weight: 2 },
  { term: 'medical emergency', weight: 3 },
  { term: 'crisis', weight: 3 },
  { term: 'cannot attend exam', weight: 3 },
  { term: 'self-harm', weight: 4 },
  { term: 'harassment', weight: 3 },
  { term: 'eviction', weight: 3 },
  { term: 'overdue', weight: 2 },
];

function tokenizeAndMatch(text) {
  const lower = (text || '').toLowerCase();
  const scores = CATEGORY_RULES.map((rule) => {
    const matchedKeywords = rule.keywords.filter((kw) => lower.includes(kw));
    return {
      ...rule,
      matchedKeywords,
      score: matchedKeywords.length,
    };
  }).sort((a, b) => b.score - a.score);

  const best = scores[0];
  const secondary = scores
    .slice(1)
    .filter((s) => s.score > 0 && s.departmentCode !== best.departmentCode)
    .slice(0, 2);

  return { best, secondary };
}

function classifyCaseLocal(title = '', description = '') {
  const combined = `${title} ${description}`.trim();
  const { best, secondary } = tokenizeAndMatch(combined);

  const suggestedCategory = best && best.score > 0 ? best.category : 'Other Issues';
  const suggestedDepartmentCode = best && best.score > 0 ? best.departmentCode : 'ADMIN';
  const suggestedDepartmentName = best && best.score > 0 ? best.departmentName : 'Administration & Finance';

  const priorityResult = detectPriorityLocal(title, description, suggestedCategory);

  const allKeywords = new Set();
  if (best) best.matchedKeywords.forEach((k) => allKeywords.add(k));
  secondary.forEach((s) => s.matchedKeywords.forEach((k) => allKeywords.add(k)));

  return {
    suggestedCategory,
    suggestedDepartmentCode,
    suggestedDepartmentName,
    secondaryDepartments: secondary.map((s) => ({
      departmentCode: s.departmentCode,
      departmentName: s.departmentName,
      reason: `Matched keywords: ${s.matchedKeywords.join(', ')}`,
    })),
    suggestedPriority: priorityResult.priority,
    requiresHumanReview: priorityResult.requiresHumanReview,
    keywords: [...allKeywords].slice(0, 8),
    confidenceNote:
      best && best.score > 0
        ? `Matched ${best.score} domain signal(s) for ${suggestedCategory}.`
        : 'No strong domain keywords matched; defaulted to general review.',
    provider: 'node-rule-engine',
  };
}

function detectPriorityLocal(title = '', description = '', category = '') {
  const lower = `${title} ${description}`.toLowerCase();
  let urgencyScore = 0;
  const triggers = [];

  for (const sig of URGENCY_SIGNALS) {
    if (lower.includes(sig.term)) {
      urgencyScore += sig.weight;
      triggers.push(sig.term);
    }
  }

  const isSensitive = ['Mental Wellbeing Support', 'Personal Support'].includes(category) ||
    lower.includes('crisis') ||
    lower.includes('harassment') ||
    lower.includes('self-harm');

  let priority = 'Medium';
  if (urgencyScore >= 4) priority = 'Urgent';
  else if (urgencyScore >= 2 || isSensitive) priority = 'High';
  else if (lower.length < 40 && urgencyScore === 0) priority = 'Low';

  return {
    priority,
    urgencyScore,
    triggers,
    requiresHumanReview: isSensitive || priority === 'Urgent',
    guidance: isSensitive
      ? 'Sensitive wellbeing/personal support signal detected. Routed for confidential human review.'
      : 'Priority estimated from urgency keywords and deadlines; staff can override.',
    provider: 'node-rule-engine',
  };
}

function summarizeCaseLocal(caseDoc, historyList = [], assignments = []) {
  const deptNames = new Set();
  if (caseDoc.primaryDepartment?.name) deptNames.add(caseDoc.primaryDepartment.name);
  (caseDoc.secondaryDepartments || []).forEach((d) => d?.name && deptNames.add(d.name));
  assignments.forEach((a) => a.department?.name && deptNames.add(a.department.name));

  const actionsTaken = historyList
    .slice(-5)
    .map((h) => `${h.action}${h.details ? `: ${h.details}` : ''}`);

  const pendingActions = [];
  if (!caseDoc.assignedStaff) pendingActions.push('Assign a responsible staff member.');
  if (caseDoc.status === 'Waiting for Student') pendingActions.push('Awaiting student reply or document submission.');
  if (caseDoc.status === 'Waiting for Another Department') pendingActions.push('Awaiting input from collaborating department.');
  if (caseDoc.status === 'Escalated') pendingActions.push('Immediate HOD/Principal escalation review required.');
  if (pendingActions.length === 0 && !['Resolved', 'Closed'].includes(caseDoc.status)) {
    pendingActions.push(`Continue investigation under ${caseDoc.status} stage.`);
  }

  return {
    mainProblem: `${caseDoc.title} (${caseDoc.category}) — ${caseDoc.description.slice(0, 180)}${caseDoc.description.length > 180 ? '...' : ''}`,
    actionsTaken: actionsTaken.length > 0 ? actionsTaken : ['Case submitted and logged in UniCare.'],
    departmentsInvolved: [...deptNames],
    pendingActions,
    currentProgress: `Status is "${caseDoc.status}" with "${caseDoc.priority}" priority.`,
    provider: 'node-rule-engine',
  };
}

function answerAssistantLocal(question = '', faqs = [], departments = []) {
  const lower = question.toLowerCase();

  // Check FAQs by keyword overlap
  let bestFaq = null;
  let bestScore = 0;
  for (const faq of faqs) {
    const tokens = `${faq.question} ${(faq.keywords || []).join(' ')}`.toLowerCase().split(/\W+/);
    let score = 0;
    for (const tok of tokens) {
      if (tok.length > 3 && lower.includes(tok)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestFaq = faq;
    }
  }

  if (bestFaq && bestScore >= 2) {
    return {
      reply: bestFaq.answer,
      matchedTopic: bestFaq.category,
      suggestedAction: 'If you still need personalized help, click "Create New Case" in your student portal.',
      provider: 'node-rule-engine',
    };
  }

  // Guidance for submitting or checking case statuses
  if (lower.includes('submit') || lower.includes('new case') || lower.includes('raise')) {
    return {
      reply: 'To submit a support request, go to "Create New Case" in your Student Dashboard, enter a clear title and description (our AI classifier will suggest the category and department), attach any supporting PDFs or images, and submit. You will receive a unique Case ID (e.g., UC-2026-0001).',
      matchedTopic: 'Case Submission',
      suggestedAction: 'Navigate to /student/cases/new',
      provider: 'node-rule-engine',
    };
  }

  if (lower.includes('status') || lower.includes('meaning') || lower.includes('track')) {
    return {
      reply: 'UniCare case statuses track your case step-by-step: Submitted -> Under Review -> Assigned -> In Progress -> (Waiting for Student / Waiting for Another Department / Escalated) -> Resolved -> Closed. You can view the live timeline inside "My Cases".',
      matchedTopic: 'Case Statuses',
      suggestedAction: 'Navigate to /student/cases',
      provider: 'node-rule-engine',
    };
  }

  // Try recommending a department from the student's question
  const classification = classifyCaseLocal(question, '');
  if (classification.suggestedCategory !== 'Other Issues') {
    const matchedDept = departments.find((d) => d.code === classification.suggestedDepartmentCode);
    return {
      reply: `Based on your question, this sounds related to "${classification.suggestedCategory}". The recommended department is **${matchedDept ? matchedDept.name : classification.suggestedDepartmentName}**. You can submit a request directly to them from the "Create New Case" page.`,
      matchedTopic: classification.suggestedCategory,
      suggestedDepartment: matchedDept ? matchedDept.name : classification.suggestedDepartmentName,
      suggestedAction: 'Navigate to /student/cases/new',
      provider: 'node-rule-engine',
    };
  }

  return {
    reply: 'I am the UniCare Support Assistant. I can help explain how to submit a case, clarify case statuses, identify the right college department (Academic, Administration, Exam Cell, Hostel, Transport, IT, or Confidential Counselling), and answer campus FAQs. Note: For privacy, I cannot access private student case records.',
    matchedTopic: 'General Support',
    suggestedAction: 'Try asking about attendance shortages, fee receipts, exam hall tickets, or confidential counselling.',
    provider: 'node-rule-engine',
  };
}

module.exports = {
  classifyCaseLocal,
  detectPriorityLocal,
  summarizeCaseLocal,
  answerAssistantLocal,
};
