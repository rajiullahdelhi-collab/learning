// Stages, phases, roles, modules, categories — single source of truth

export const STAGES = [
  { id: "sales_handoff", name: "Sales Handoff", phase: "initiation" },
  { id: "billing_approval", name: "Billing Approval", phase: "initiation" },
  { id: "assignment", name: "Assignment", phase: "initiation" },
  { id: "project_planning", name: "Project Planning", phase: "planning" },
  { id: "kickoff", name: "Kick-off Meeting", phase: "planning" },
  { id: "plan_sharing", name: "Plan Sharing", phase: "planning" },
  { id: "data_requirements", name: "Data Requirements", phase: "data" },
  { id: "data_migration", name: "Data Migration", phase: "data" },
  { id: "data_verification", name: "Data Verification", phase: "data" },
  { id: "travel_planning", name: "Travel Planning", phase: "execution" },
  { id: "onsite_execution", name: "On-site Execution", phase: "execution" },
  { id: "tech_support_handover", name: "Tech Support Handover", phase: "execution" },
  { id: "handover_meeting", name: "Handover Meeting", phase: "closure" },
  { id: "school_signoff", name: "School Sign-off", phase: "closure" },
  { id: "certificate_issuance", name: "Certificate Issuance", phase: "closure" },
  { id: "handover_submission", name: "Handover Submission", phase: "closure" },
  { id: "expense_submission", name: "Expense Submission", phase: "closure" },
];

export const PHASES = [
  { id: "initiation", name: "Initiation", short: "01" },
  { id: "planning", name: "Planning", short: "02" },
  { id: "data", name: "Data & Setup", short: "03" },
  { id: "execution", name: "Execution", short: "04" },
  { id: "closure", name: "Closure", short: "05" },
];

export const ROLES = [
  { id: "sales", name: "Sales Team", short: "Sales" },
  { id: "billing", name: "Billing Team", short: "Billing" },
  { id: "head", name: "Implementation Head", short: "Head" },
  { id: "consultant", name: "Implementation Consultant", short: "Consultant" },
  { id: "school", name: "School Stakeholder", short: "School" },
];

export const ERP_MODULES = [
  "Admissions", "Fees", "Academics", "Examinations", "Attendance",
  "Library", "Transport", "HR & Payroll", "Timetable", "Parent Portal",
  "Communication", "Reports & Analytics",
];

export const PRIORITIES = [
  { id: "high", name: "High", dot: "bg-red-500" },
  { id: "medium", name: "Medium", dot: "bg-amber-500" },
  { id: "low", name: "Low", dot: "bg-emerald-500" },
];

export const STATUS_META = {
  not_started: { label: "Not Started", bg: "bg-zinc-100", text: "text-zinc-600", border: "border-zinc-200", dot: "bg-zinc-400" },
  in_progress: { label: "In Progress", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" },
  completed:   { label: "Completed",   bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" },
  blocked:     { label: "Blocked",     bg: "bg-red-50", text: "text-red-700", border: "border-red-200", dot: "bg-red-500" },
};

export const PROJECT_STATUS_META = {
  on_track:  { label: "On Track",  bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  at_risk:   { label: "At Risk",   bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  delayed:   { label: "Delayed",   bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
  completed: { label: "Completed", bg: "bg-zinc-100", text: "text-zinc-700", border: "border-zinc-300" },
};

export const EXPENSE_CATEGORIES = ["Travel", "Hotel", "Food", "Misc"];
export const EXPENSE_STATUSES = ["Pending", "Approved", "Rejected", "Reimbursed"];

export const DATA_CHECKLIST_ITEMS = [
  "Student Master Data", "Staff Master Data", "Class & Section Mapping",
  "Subject Master", "Timetable Data", "Fee Structure", "Historical Attendance",
  "Examination Records", "Library Catalogue", "Transport Routes",
];

export const MIGRATION_MODULES = [
  "Admissions", "Fees", "Academics", "HR & Payroll", "Timetable", "Library", "Transport",
];

export const ROLE_NAV = {
  sales:      ["dashboard", "all_projects", "new_project", "timeline", "reports"],
  billing:    ["dashboard", "all_projects", "timeline", "reports"],
  head:       ["dashboard", "all_projects", "timeline", "workload", "expenses", "reports"],
  consultant: ["dashboard", "my_projects", "timeline", "expenses", "reports"],
  school:     ["dashboard", "my_projects"],
};
