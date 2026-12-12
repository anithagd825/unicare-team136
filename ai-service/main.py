import os
from typing import List, Optional, Dict, Any
from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

load_dotenv()

app = FastAPI(title="UniCare AI Microservice", version="1.0.0")

# Domain training corpus for lightweight local TF-IDF + keyword classification
CATEGORY_DEFINITIONS = [
    {
        "category": "Mental Wellbeing Support",
        "departmentCode": "COUNSEL",
        "departmentName": "Student Counselling & Wellbeing",
        "defaultPriority": "High",
        "sensitive": True,
        "corpus": "anxiety stress depression panic mental wellbeing counselling overwhelmed crisis lonely burnout sleep self-harm emotional support",
    },
    {
        "category": "Personal Support",
        "departmentCode": "COUNSEL",
        "departmentName": "Student Counselling & Wellbeing",
        "defaultPriority": "High",
        "sensitive": True,
        "corpus": "harassment bullying family emergency bereavement personal safety confidential support distress",
    },
    {
        "category": "Fee and Scholarship Issues",
        "departmentCode": "ADMIN",
        "departmentName": "Administration & Finance",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "tuition fee scholarship refund payment receipt challan financial aid dues stipend installment invoice bank reconciliation",
    },
    {
        "category": "Attendance Problems",
        "departmentCode": "ACAD",
        "departmentName": "Academic Affairs",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "attendance shortage absent medical leave condonation percentage detained lab classes missed biometric",
    },
    {
        "category": "Examination Issues",
        "departmentCode": "EXAM",
        "departmentName": "Examination Cell",
        "defaultPriority": "High",
        "sensitive": False,
        "corpus": "exam hall ticket admit card revaluation grade marks transcript backlog supplementary result assessment",
    },
    {
        "category": "Hostel Issues",
        "departmentCode": "HOSTEL",
        "departmentName": "Hostel & Residential Life",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "hostel room dorm mess food water warden roommate electricity laundry accommodation curfew",
    },
    {
        "category": "Transport Issues",
        "departmentCode": "TRANS",
        "departmentName": "Campus Transport",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "bus transport shuttle route pass driver pickup commute vehicle",
    },
    {
        "category": "Technical Issues",
        "departmentCode": "IT",
        "departmentName": "IT & Digital Services",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "wifi portal lms login password email server projector lab computer network software sso",
    },
    {
        "category": "Academic Issues",
        "departmentCode": "ACAD",
        "departmentName": "Academic Affairs",
        "defaultPriority": "Medium",
        "sensitive": False,
        "corpus": "syllabus faculty timetable course registration credits assignment project mentor advisor elective",
    },
]

_vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
_corpus_matrix = _vectorizer.fit_transform([c["corpus"] for c in CATEGORY_DEFINITIONS])

URGENCY_TERMS = {
    "deadline today": 3,
    "tomorrow": 2,
    "urgent": 2,
    "immediately": 2,
    "blocked": 2,
    "hall ticket": 2,
    "medical emergency": 3,
    "crisis": 3,
    "cannot attend exam": 3,
    "self-harm": 4,
    "harassment": 3,
    "overdue": 2,
}


class ClassifyRequest(BaseModel):
    title: str = ""
    description: str = ""


class PriorityRequest(BaseModel):
    title: str = ""
    description: str = ""
    category: str = ""


class SummarizeRequest(BaseModel):
    caseId: str
    title: str
    description: str
    category: str
    status: str
    priority: str
    primaryDepartment: str = ""
    secondaryDepartments: List[str] = []
    history: List[str] = []


class AssistantRequest(BaseModel):
    question: str
    faqs: List[Dict[str, Any]] = []
    departments: List[Dict[str, Any]] = []


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "UniCare Python AI Service",
        "externalLlmConfigured": bool(os.getenv("OPENAI_API_KEY") or os.getenv("GEMINI_API_KEY")),
        "provider": "python-local-nlp",
    }


@app.post("/priority")
def detect_priority(req: PriorityRequest):
    text = f"{req.title} {req.description}".lower()
    score = 0
    triggers = []
    for term, weight in URGENCY_TERMS.items():
        if term in text:
            score += weight
            triggers.append(term)

    is_sensitive = req.category in ("Mental Wellbeing Support", "Personal Support") or any(
        t in text for t in ("crisis", "harassment", "self-harm")
    )

    priority = "Medium"
    if score >= 4:
        priority = "Urgent"
    elif score >= 2 or is_sensitive:
        priority = "High"
    elif len(text.strip()) < 35 and score == 0:
        priority = "Low"

    return {
        "priority": priority,
        "urgencyScore": score,
        "triggers": triggers,
        "requiresHumanReview": bool(is_sensitive or priority == "Urgent"),
        "guidance": (
            "Sensitive wellbeing/personal support detected. Routed for confidential human review."
            if is_sensitive
            else "Priority derived from transparent TF-IDF & urgency heuristics; human review recommended for Urgent cases."
        ),
        "provider": "python-local-nlp",
    }


@app.post("/classify")
def classify_case(req: ClassifyRequest):
    combined = f"{req.title} {req.description}".strip()
    if not combined:
        return {
            "suggestedCategory": "Other Issues",
            "suggestedDepartmentCode": "ADMIN",
            "suggestedDepartmentName": "Administration & Finance",
            "secondaryDepartments": [],
            "suggestedPriority": "Medium",
            "requiresHumanReview": False,
            "keywords": [],
            "confidenceNote": "Empty input; defaulted to Administration.",
            "provider": "python-local-nlp",
        }

    vec = _vectorizer.transform([combined])
    sims = cosine_similarity(vec, _corpus_matrix)[0]
    ranked_indices = sims.argsort()[::-1]

    best_idx = int(ranked_indices[0])
    best_score = float(sims[best_idx])
    best = CATEGORY_DEFINITIONS[best_idx]

    if best_score < 0.05:
        suggested_cat = "Other Issues"
        dept_code = "ADMIN"
        dept_name = "Administration & Finance"
        is_sensitive = False
    else:
        suggested_cat = best["category"]
        dept_code = best["departmentCode"]
        dept_name = best["departmentName"]
        is_sensitive = best["sensitive"]

    secondary = []
    seen_depts = {dept_code}
    for idx in ranked_indices[1:4]:
        sc = float(sims[int(idx)])
        cand = CATEGORY_DEFINITIONS[int(idx)]
        if sc >= 0.08 and cand["departmentCode"] not in seen_depts and not cand["sensitive"]:
            seen_depts.add(cand["departmentCode"])
            secondary.append(
                {
                    "departmentCode": cand["departmentCode"],
                    "departmentName": cand["departmentName"],
                    "reason": f"Secondary semantic match ({cand['category']}, score {sc:.2f})",
                }
            )

    # Extract matched keywords from corpus vocabulary
    lower = combined.lower()
    keywords = [w for w in best["corpus"].split() if w in lower][:8]

    prio_res = detect_priority(PriorityRequest(title=req.title, description=req.description, category=suggested_cat))

    return {
        "suggestedCategory": suggested_cat,
        "suggestedDepartmentCode": dept_code,
        "suggestedDepartmentName": dept_name,
        "secondaryDepartments": secondary[:2],
        "suggestedPriority": prio_res["priority"],
        "requiresHumanReview": bool(is_sensitive or prio_res["requiresHumanReview"]),
        "keywords": keywords,
        "confidenceNote": f"TF-IDF cosine similarity {best_score:.2f} for {suggested_cat}.",
        "provider": "python-local-nlp",
    }


@app.post("/summarize")
def summarize_case(req: SummarizeRequest):
    depts = [d for d in ([req.primaryDepartment] + req.secondaryDepartments) if d]
    depts_unique = list(dict.fromkeys(depts))
    actions = req.history[-5:] if req.history else ["Case submitted and logged in UniCare."]

    pending = []
    if req.status == "Waiting for Student":
        pending.append("Awaiting student follow-up response or document upload.")
    elif req.status == "Waiting for Another Department":
        pending.append("Awaiting cross-department collaboration update.")
    elif req.status == "Escalated":
        pending.append("Escalated case requires senior HOD/Principal intervention.")
    elif req.status not in ("Resolved", "Closed"):
        pending.append(f"Continue active resolution under {req.status} workflow.")

    snippet = req.description[:180] + ("..." if len(req.description) > 180 else "")
    return {
        "mainProblem": f"{req.title} ({req.category}) — {snippet}",
        "actionsTaken": actions,
        "departmentsInvolved": depts_unique,
        "pendingActions": pending,
        "currentProgress": f"Status is '{req.status}' with '{req.priority}' priority.",
        "provider": "python-local-nlp",
    }


@app.post("/assistant")
def assistant_chat(req: AssistantRequest):
    q = req.question.strip()
    q_lower = q.lower()

    if req.faqs:
        faq_texts = [f"{f.get('question', '')} {' '.join(f.get('keywords', []))}" for f in req.faqs]
        vec = TfidfVectorizer(stop_words="english")
        mat = vec.fit_transform(faq_texts + [q])
        sims = cosine_similarity(mat[-1], mat[:-1])[0]
        best_idx = int(sims.argmax())
        if float(sims[best_idx]) >= 0.18:
            matched = req.faqs[best_idx]
            return {
                "reply": matched.get("answer", ""),
                "matchedTopic": matched.get("category", "FAQ"),
                "suggestedAction": "If you need case-specific action, submit a request via Create New Case.",
                "provider": "python-local-nlp",
            }

    if any(k in q_lower for k in ("submit", "new case", "raise", "create")):
        return {
            "reply": "To submit a support request, open 'Create New Case' in your Student Portal, describe your issue (UniCare AI suggests the category & department automatically), attach any PDF/image evidence, and submit to receive your UC-YYYY-NNNN tracking ID.",
            "matchedTopic": "Case Submission",
            "suggestedAction": "Navigate to /student/cases/new",
            "provider": "python-local-nlp",
        }

    if any(k in q_lower for k in ("status", "track", "meaning")):
        return {
            "reply": "Case statuses follow: Submitted -> Under Review -> Assigned -> In Progress -> (Waiting for Student / Waiting for Another Department / Escalated) -> Resolved -> Closed.",
            "matchedTopic": "Case Statuses",
            "suggestedAction": "Navigate to /student/cases",
            "provider": "python-local-nlp",
        }

    cls = classify_case(ClassifyRequest(title=q, description=q))
    if cls["suggestedCategory"] != "Other Issues":
        return {
            "reply": f"This query relates to '{cls['suggestedCategory']}'. The recommended department is {cls['suggestedDepartmentName']}. You can open a case directly from Create New Case.",
            "matchedTopic": cls["suggestedCategory"],
            "suggestedDepartment": cls["suggestedDepartmentName"],
            "suggestedAction": "Navigate to /student/cases/new",
            "provider": "python-local-nlp",
        }

    return {
        "reply": "I am the UniCare Support Assistant. Ask me how to submit a case, what case statuses mean, or which college department handles attendance, fees, exams, hostel, transport, IT, or confidential counselling. (I never access private student records.)",
        "matchedTopic": "General Support",
        "suggestedAction": "Ask a question about campus support services.",
        "provider": "python-local-nlp",
    }
