# EduNext ERP Implementation Tracker — PRD

## Original Problem Statement
Internal tool for school ERP company "EduNext" to manage end-to-end school onboarding projects. Single-page React app + Tailwind. 5 role-based views, 17-stage project lifecycle, dashboards, timeline, workload, expenses, reports.

## v2 (Feb 2026) — Backend, Auth, Masters, Stakeholders, Sub-modules, File uploads

### Architecture
- **Backend**: FastAPI + MongoDB (Motor async driver), JWT via httpOnly cookies, bcrypt-hashed passwords, brute-force lockout (5 fails / 15 min).
- **Object Storage**: Emergent built-in object storage (`integrations.emergentagent.com/objstore`), files referenced in MongoDB with soft-delete.
- **Frontend**: React 19 + react-router + Tailwind + shadcn/ui + recharts + axios (withCredentials).
- **State**: AuthContext + AppContext fetch from API; mutations call API + refresh.
- **Design System**: Swiss/Brutalist — Cabinet Grotesk + IBM Plex Sans, indigo-900 primary, saffron accent, status palette grey/blue/green/red.

### Roles & Logins (separate)
1. **Sales** — creates projects, hands off to Billing.
2. **Billing** — validates POs, approves billing.
3. **Implementation Head** — assigns/re-assigns consultants, approves expenses, manages masters.
4. **Implementation Consultant** — executes assigned projects, validates uploaded data files.
5. **School Stakeholder** — read-only; can view status, milestones, comment, and **upload files** for data collection. **Cannot see** contract value or expenses.

### What's Been Implemented (v2)
- **Auth**: JWT cookies, login/logout/me, brute force protection, /memory/test_credentials.md.
- **Masters (Setup & Masters page, Head only)**:
  - Team & Users — add/edit users, toggle active/inactive, role-specific seeding.
  - Modules & Sub-modules — full CRUD, sub-module list per module.
- **Multiple stakeholders per project** — primary toggle, financial-access toggle, role tag.
- **Project re-assignment** — Head action via dialog; logs activity.
- **Sub-module timeline** — sub-modules under each module with date range; "Modules Timeline" tab.
- **Inline validation** — New Project form shows per-field errors.
- **School role financial hide** — server-side: `contract_value=null`, `expenses=[]`, billing/expense stage data scrubbed; client-side: hides Expenses tab, shows "(hidden)" for INR.
- **Module-wise Data Collection** — file upload (any file type, ≤50 MB) per module, with item tag. Consultants validate (valid/rejected with notes); soft delete; download protected by auth.
- **Project Detail tabs**: Active Stage · Data Collection · Modules Timeline · History · Notes · Stage Gantt · Expenses (hidden for school).
- **Hardening**: file delete restricted to uploader or Head; consultant_id changes only via /assign endpoint; brute-force lockout.

### Test Coverage (Iteration 3)
- Backend: 23 base + 14 notification = 37 pytest cases — 100% pass.
- Frontend: notification bell badge + dropdown + mark-read/all flows verified.
- 0 console / page errors.

## v3 (Feb 2026) — In-app Notifications
- Per-user `notifications` collection with indexes on (user_id, created_at) and (user_id, read_at).
- Endpoints: `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`.
- Fan-out triggers wired into: assignment/re-assignment, stage complete, stage blocked (block only, not unblock), comment, file upload, file validate, expense status change.
- Frontend bell shows orange badge with unread count (caps at 9+), dropdown shows time-ago, click navigates to project + auto-marks read, "Mark all read" bulk control.
- Polls every 30s via `useNotifications` hook.

### Test Coverage (Iteration 2)
- Backend: 23 pytest cases — 100% pass.
- Frontend: full Playwright walkthrough across all 5 roles — 100% pass.
- 0 console / page errors.

## Backlog (P1 / P2)
- **P1**: Email notifications on stage completion + assignment; per-stage attachment preview/thumbnail.
- **P2**: Split server.py into `routers/` + `models/`; streaming uploads; TTL index on login_attempts.
- **P2**: Consultant utilization heatmap; cost-overrun alerts; school NPS trend; configurable phase/stage definitions.
- **P2**: Multi-tenant org support; OAuth (Google) for school stakeholders.
- **P2**: Granular per-field stage permissions; bulk re-assignment.

## Key Files
- Backend: `/app/backend/{server.py, auth_utils.py, storage_utils.py, seed_data.py, .env}`
- Frontend lib: `/app/frontend/src/lib/{api.js, constants.js, helpers.js}`
- Contexts: `/app/frontend/src/context/{AuthContext.jsx, AppContext.jsx}`
- Components: `Layout, NewProjectDialog, ExpenseDialog, ReassignDialog, ActiveStagePanel, PhaseRail, DataCollectionPanel, StakeholdersPanel, Badges`
- Pages: `Login, Dashboard, ProjectsList, ProjectDetail, NewProjectPage, Timeline, Workload, Expenses, Reports, Settings`
- Tests: `/app/backend/tests/backend_test.py`, `/app/test_reports/iteration_*.json`
