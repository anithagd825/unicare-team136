# UniCare – Intelligent Joined-Up Student Support and Case Management System

**Core Concept:** *One Student – Multiple Support Teams – One Connected Case History.*

UniCare is a full-stack college & university student support platform connecting Academic Affairs, Administration & Finance, Examination Cell, Hostel, Transport, IT Services, and Confidential Student Counselling inside a unified, role-secured case management workflow.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Lucide React, Recharts, Axios
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), JWT, bcryptjs, Multer, express-validator
- **AI Microservice:** Python FastAPI + scikit-learn TF-IDF / rule-based NLP engine (`ai-service/`) with optional OpenAI/Gemini LLM support via environment variables and automatic Node.js rule-engine fallback
- **Testing:** Jest + Supertest + `mongodb-memory-server`

---

## Project Structure

```text
unicare/
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable badges, StatCard, CaseListView, CaseTimeline, AiAssistantDrawer
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── layouts/         # PublicLayout, DashboardLayout
│   │   ├── pages/
│   │   │   ├── public/      # Landing, About, Features, Contact, Login, Register, ForgotPassword
│   │   │   ├── student/     # Dashboard, CreateCase, MyCases, CaseHistory, Profile, Feedback
│   │   │   ├── staff/       # Dashboard, AssignedCases, CaseManagement, TeamCollaboration, FollowUps
│   │   │   ├── hod/         # Dashboard, DepartmentCases, StaffAssignment, DepartmentReports
│   │   │   ├── administration/ # Dashboard, AdministrativeRequests, DocumentVerification
│   │   │   ├── counsellor/  # Dashboard, ConfidentialCases, FollowUpSchedule
│   │   │   ├── principal/   # Dashboard, InstitutionAnalytics, DepartmentPerformance, Escalations
│   │   │   ├── admin/       # Users, Departments, Categories, SystemSettings, ReportsAnalytics
│   │   │   └── shared/      # CaseDetailsPage, NotificationsPage
│   │   ├── services/        # Axios API client
│   │   └── utils/           # Status/priority formatters
├── backend/
│   ├── config/              # MongoDB connection (MONGO_URI + in-memory fallback), constants
│   ├── controllers/         # REST API controllers
│   ├── middleware/          # JWT auth, RBAC & confidentiality guards, Multer upload, error handler
│   ├── models/              # 16 Mongoose schemas (User, StudentProfile, Case, RelatedCase, etc.)
│   ├── routes/              # Express API routes
│   ├── services/            # AI orchestration, analytics aggregations, notification dispatch
│   ├── tests/               # Jest + Supertest integration test suite
│   └── utils/               # Case ID generator & seed data
├── ai-service/              # Python FastAPI NLP microservice
└── docs/                    # API documentation
```

---

## Setup & Installation

### 1. Environment Variables
Copy `.env.example` files before running in production:
- `backend/.env.example` → `backend/.env`
- `frontend/.env.example` → `frontend/.env`
- `ai-service/.env.example` → `ai-service/.env`

> **Database Note:** Set `MONGO_URI` in `backend/.env` to connect to local MongoDB or MongoDB Atlas. If no local `mongod` service is running in development (`USE_MEMORY_DB_FALLBACK=true`), UniCare automatically starts an in-process `mongodb-memory-server` and seeds synthetic demo data so all workflows function out of the box.

> **AI Note:** Leave `OPENAI_API_KEY` and `GEMINI_API_KEY` blank to run completely offline using the Python FastAPI TF-IDF NLP engine (`ai-service/`) or the Node.js deterministic rule engine. UniCare transparently reports which provider handled each request.

### 2. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

**Python AI Microservice (Optional — Node.js fallback runs automatically if omitted):**
```bash
cd ai-service
pip install -r requirements.txt
```

---

## Running the Application

1. **Start Backend API (Port 5000):**
   ```bash
   cd backend
   npm run dev
   ```
   *(Automatically connects to MongoDB and seeds demo data on first launch when `AUTO_SEED=true`.)*

2. **Start Python AI Microservice (Port 8001, optional):**
   ```bash
   cd ai-service
   uvicorn main:app --host 127.0.0.1 --port 8001
   ```

3. **Start Frontend (Port 5173):**
   ```bash
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.

---

## Automated Testing

Run backend API, RBAC, confidentiality isolation, multi-department coordination, and analytics tests:
```bash
cd backend
npm test
```

Build frontend bundle verification:
```bash
cd frontend
npm run build
```

---

## Demo Login Accounts (Synthetic Demonstration Data)

All demo accounts share password: **`Demo@1234`** (also available as one-click quick-fill buttons on `/login`):

| Role | Email | Focus |
| :--- | :--- | :--- |
| **Student** | `student@unicare.edu` | Submit cases, track UC-2026-0001/0002, confidential UC-2026-0003 |
| **Faculty / Staff** | `staff.acad@unicare.edu` | Academic Affairs case handling & cross-department collaboration |
| **Head of Department (HOD)** | `hod.acad@unicare.edu` | Assign staff, monitor overdue risks, approve resolutions |
| **Administration** | `admin@unicare.edu` | Fee/scholarship clearances & document verification |
| **Student Counsellor** | `counsellor@unicare.edu` | Isolated confidential counselling records & follow-ups |
| **Principal / Super Admin** | `principal@unicare.edu` | Institution-wide analytics, escalations, user/dept/settings admin |
