# EduNext ERP Implementation Tracker — PRD

## Original Problem Statement
Internal tool for school ERP company "EduNext" to manage end-to-end school onboarding projects. Single-page React app + Tailwind, no backend required. 5 role-based views, 17-stage project lifecycle, dashboards, timeline, workload, expenses, reports.

## Architecture
- **Frontend only** — React 19 + react-router-dom + Tailwind + shadcn/ui + recharts + lucide-react.
- **State**: React `useReducer` inside `AppContext`, persisted to `localStorage` (key `edunext_erp_tracker_v1`).
- **Routing**: react-router with role-conditional nav (constants.ROLE_NAV).
- **Design System**: Swiss/Brutalist — Cabinet Grotesk + IBM Plex Sans, indigo-900 primary, saffron accent, grey/blue/green/red status palette, 1px borders, max rounded-md.
- **Stage system**: 17 stages → 5 macro-phases (Initiation, Planning, Data & Setup, Execution, Closure) rendered as a Phase Rail.

## Roles & Personas
1. **Sales Team** — creates projects, hands off to Billing.
2. **Billing Team** — validates POs, approves billing.
3. **Implementation Head** — assigns consultants, approves expenses, monitors workload & reports.
4. **Implementation Consultant** — executes assigned projects through 17 stages.
5. **School Stakeholder** — read-only access to own project.

## Core Requirements (Static)
- Role switcher (top-right) toggles persona and visible nav.
- 17-stage pipeline grouped into 5 macro phases on every project detail.
- Projects: create, assign, complete stages, block, comment, document upload (simulated), expense submission.
- Dashboard KPIs + bar chart (by stage) + donut (by consultant) + upcoming go-lives + activity feed.
- Gantt-style Timeline view across all projects with monthly/weekly toggle.
- Team Workload cards with capacity heatmap (low/medium/high).
- Global Expense tracker with filters and inline approve/reject (Head only).
- Reports module — 4 tabs with CSV export.

## What's Been Implemented (v1 — 2026-02-09)
- Full 17-stage lifecycle with per-stage forms (PO, milestones, kickoff/MOM, data checklist, migration %, verification, travel legs, daily logs, sign-off rating, certificates, handover).
- 5 dummy projects across stages (DPS Bangalore, Loyola Chennai, Vibgyor Pune, St. Xavier's Mumbai, KV Hyderabad) with realistic INR contract values, comments, expenses, documents.
- All 5 role views with role-conditional sidebar.
- Dashboard, All Projects (search + filters), My Projects, Project Detail (6 tabs), Timeline, Workload, Expenses (filters + Head approval), Reports (CSV export), New Project dialog, Expense dialog.
- localStorage persistence + Reset Demo Data control.
- Toasts for actions, modals for forms, sonner.
- Testing agent: 18/18 scenarios pass, 0 console errors.

## Backlog (P1 / P2)
- **P1**: inline validation errors on New Project form fields; per-stage attachment preview; granular permissions per role on stage forms.
- **P2**: split ActiveStagePanel.jsx per-stage forms into per-file modules; configurable phase definitions; multi-school stakeholder accounts; in-app notification center vs dropdown.
- **P2**: real backend with auth + DB persistence + multi-tenant org support.
- **P2**: deeper analytics (consultant utilization heatmap, cost-overrun reports, NPS trend).

## Key Files
- `/app/frontend/src/context/AppContext.jsx` — state machine
- `/app/frontend/src/lib/seed.js` — 5 dummy projects
- `/app/frontend/src/lib/constants.js` — STAGES/PHASES/ROLES/ROLE_NAV
- `/app/frontend/src/components/{Layout,PhaseRail,ActiveStagePanel,NewProjectDialog,ExpenseDialog,Badges}.jsx`
- `/app/frontend/src/pages/{Dashboard,ProjectsList,ProjectDetail,Timeline,Workload,Expenses,Reports}.jsx`
