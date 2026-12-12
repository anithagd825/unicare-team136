const axios = require('axios');
const {
  classifyCaseLocal,
  detectPriorityLocal,
  summarizeCaseLocal,
  answerAssistantLocal,
} = require('./aiFallback');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8001';

/**
 * Helper to call Python FastAPI microservice with short timeout,
 * falling back cleanly to local Node engine if unavailable.
 */
async function callPythonAi(endpoint, payload) {
  try {
    const resp = await axios.post(`${AI_SERVICE_URL}${endpoint}`, payload, {
      timeout: 2500,
    });
    return resp.data;
  } catch {
    return null;
  }
}

/**
 * Optional external LLM call when OPENAI_API_KEY or GEMINI_API_KEY is explicitly configured.
 * Never fakes availability; returns null if keys are absent or call fails.
 */
async function callConfiguredLlm(systemPrompt, userPrompt) {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (openaiKey) {
    try {
      const resp = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
        },
        {
          headers: { Authorization: `Bearer ${openaiKey}` },
          timeout: 6000,
        }
      );
      return { text: resp.data.choices[0]?.message?.content, provider: 'openai' };
    } catch {
      return null;
    }
  }

  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
        {
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        },
        { timeout: 6000 }
      );
      const text = resp.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return text ? { text, provider: 'gemini' } : null;
    } catch {
      return null;
    }
  }

  return null;
}

async function classifyCase(title, description) {
  // 1. Try Python AI service first
  const pyResult = await callPythonAi('/classify', { title, description });
  if (pyResult) return pyResult;

  // 2. Try configured external LLM if API key is present
  const llm = await callConfiguredLlm(
    'You are a university student support case classifier. Return strict JSON with keys: suggestedCategory, suggestedDepartmentCode (ACAD|ADMIN|EXAM|HOSTEL|TRANS|IT|COUNSEL), suggestedPriority (Low|Medium|High|Urgent), keywords (array of strings), requiresHumanReview (boolean).',
    `Title: ${title}\nDescription: ${description}`
  );
  if (llm?.text) {
    try {
      const jsonMatch = llm.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return { ...classifyCaseLocal(title, description), ...parsed, provider: llm.provider };
      }
    } catch {
      // Fallback below
    }
  }

  // 3. Deterministic local fallback
  return classifyCaseLocal(title, description);
}

async function detectPriority(title, description, category) {
  const pyResult = await callPythonAi('/priority', { title, description, category });
  if (pyResult) return pyResult;
  return detectPriorityLocal(title, description, category);
}

async function summarizeCase(caseDoc, historyList, assignments) {
  const payload = {
    caseId: caseDoc.caseId,
    title: caseDoc.title,
    description: caseDoc.description,
    category: caseDoc.category,
    status: caseDoc.status,
    priority: caseDoc.priority,
    primaryDepartment: caseDoc.primaryDepartment?.name || '',
    secondaryDepartments: (caseDoc.secondaryDepartments || []).map((d) => d?.name).filter(Boolean),
    history: historyList.map((h) => `${h.action}: ${h.details || ''}`),
  };
  const pyResult = await callPythonAi('/summarize', payload);
  if (pyResult) return pyResult;
  return summarizeCaseLocal(caseDoc, historyList, assignments);
}

async function assistantChat(question, faqs, departments) {
  const pyResult = await callPythonAi('/assistant', {
    question,
    faqs: faqs.map((f) => ({ question: f.question, answer: f.answer, category: f.category, keywords: f.keywords })),
    departments: departments.map((d) => ({ name: d.name, code: d.code, categoriesHandled: d.categoriesHandled })),
  });
  if (pyResult) return pyResult;
  return answerAssistantLocal(question, faqs, departments);
}

function getAiStatus() {
  return {
    externalLlmConfigured: Boolean(process.env.OPENAI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()),
    activeExternalProvider: process.env.OPENAI_API_KEY?.trim()
      ? 'openai'
      : process.env.GEMINI_API_KEY?.trim()
      ? 'gemini'
      : null,
    pythonServiceUrl: AI_SERVICE_URL,
    localFallbackActive: true,
  };
}

module.exports = {
  classifyCase,
  detectPriority,
  summarizeCase,
  assistantChat,
  getAiStatus,
};
