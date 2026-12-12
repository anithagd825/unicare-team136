# UniCare REST API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require header:
```
Authorization: Bearer <jwt_token>
```

## 1. Health
- `GET /api/health` — Returns service health and database mode (`mongodb` or `memory-server`).

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new Student account and create `StudentProfile`.
- `POST /api/auth/login` — Authenticate any role and receive JWT token + user profile.
- `GET /api/auth/me` — Fetch current authenticated user & student profile.
- `POST /api/auth/forgot-password` — Generate reset token.
- `POST /api/auth/reset-password` — Reset password using token.

## 3. Users & Staff (`/api/users`)
- `GET /api/users` *(PRINCIPAL)* — Search/filter users across roles.
- `POST /api/users` *(PRINCIPAL)* — Create new staff, HOD, counsellor, or admin user.
- `PATCH /api/users/:id` *(PRINCIPAL)* — Update role, department, or active status.
- `GET /api/users/staff` *(Staff Roles)* — Fetch assignable staff directory.

## 4. Student Unified Profiles (`/api/students`)
- `GET /api/students` *(Staff Roles)* — List student profiles.
- `PUT /api/students/profile` *(STUDENT)* — Update personal student profile fields.
- `GET /api/students/:studentUserId/unified` *(Authorized Owner / Staff)* — Unified student profile with cross-department cases & links. Confidential counselling cases are automatically excluded unless viewer is the owning `STUDENT` or `COUNSELLOR`.

## 5. Departments & Categories (`/api/departments`, `/api/categories`)
- `GET /api/departments` — List active departments with live case & staff metrics.
- `POST /api/departments` / `PATCH /api/departments/:id` *(PRINCIPAL)*
- `GET /api/categories` — List issue categories.
- `POST /api/categories` / `PATCH /api/categories/:id` *(PRINCIPAL)*

## 6. Case Management & Multi-Department Coordination (`/api/cases`)
- `GET /api/cases` — Role-scoped, searchable, filterable, paginated list of cases.
- `POST /api/cases` *(STUDENT)* — Submit case; auto-generates `UC-YYYY-NNNN` ID and AI metadata.
- `GET /api/cases/:id` — Full case detail (comments, timeline, assignments, documents, follow-ups, related cases, feedback). Enforces `403 Forbidden` on unauthorized confidential cases.
- `PATCH /api/cases/:id` *(Staff Roles)* — Update status, priority, escalation reason, or resolution details; triggers student & linked-case notifications.
- `POST /api/cases/:id/assign` *(HOD, PRINCIPAL, ADMINISTRATION, COUNSELLOR)* — Assign primary staff owner.
- `POST /api/cases/:id/approve-resolution` *(HOD, PRINCIPAL, COUNSELLOR)* — Approve department resolution.
- `POST /api/cases/:id/collaborate` *(Staff Roles)* — Request secondary department assistance / cross-department referral.
- `POST /api/cases/:id/related` *(Staff Roles)* — Link two cases of the same student across departments.
- `POST /api/cases/:id/feedback` *(STUDENT)* — Submit post-resolution rating & feedback.
- `POST /api/cases/:caseId/comments` — Add public, internal team (`internal_team`), or confidential (`counsellor_confidential`) comment.

## 7. Documents (`/api/documents`)
- `POST /api/documents/case/:caseId` — Upload up to 5 supporting files (PDF, PNG, JPG, DOCX, TXT; max 5MB).
- `GET /api/documents/verification` *(ADMINISTRATION, HOD, PRINCIPAL, FACULTY)* — List non-confidential documents for verification.
- `PATCH /api/documents/:id/verify` *(ADMINISTRATION, HOD, PRINCIPAL, FACULTY)* — Verify or reject document.
- `GET /api/documents/:id/download` — Authorized file download.

## 8. Follow-Ups & Notifications
- `GET /api/follow-ups` / `POST /api/follow-ups` / `PATCH /api/follow-ups/:id`
- `GET /api/notifications` / `PATCH /api/notifications/:id/read` / `PATCH /api/notifications/read-all`

## 9. AI Services (`/api/ai`)
- `GET /api/ai/status` — Inspect external LLM vs local NLP/rule-engine status.
- `POST /api/ai/classify` — Smart category, department, priority & keyword suggestion.
- `POST /api/ai/detect-priority` — Urgency detection with human-review flag.
- `POST /api/ai/assistant` — Student Support Assistant (no private student data exposed).
- `GET /api/ai/summarize/:caseId` — Concise case summary from authorized history.
- `GET /api/ai/predictive-monitoring` *(Staff Roles)* — Rule-based SLA delay risk & workload alerts.
- `POST /api/ai/recommend-department` — Primary + secondary department recommendations.

## 10. Analytics & Misc
- `GET /api/analytics/dashboard` — Live MongoDB analytics tailored to the authenticated user's role.
- `GET /api/analytics/feedback` *(PRINCIPAL, HOD)*
- `GET /api/faqs` / `POST /api/faqs` / `GET /api/settings` / `PUT /api/settings` / `POST /api/contact`
