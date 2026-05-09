import { STAGES, DATA_CHECKLIST_ITEMS, MIGRATION_MODULES } from "./constants";

// Realistic team of consultants
export const CONSULTANTS = [
  { id: "c_priya", name: "Priya Iyer", email: "priya.iyer@edunext.in", city: "Bengaluru", initials: "PI" },
  { id: "c_arjun", name: "Arjun Mehta", email: "arjun.mehta@edunext.in", city: "Mumbai", initials: "AM" },
  { id: "c_kavya", name: "Kavya Reddy", email: "kavya.reddy@edunext.in", city: "Hyderabad", initials: "KR" },
  { id: "c_rahul", name: "Rahul Banerjee", email: "rahul.b@edunext.in", city: "Kolkata", initials: "RB" },
  { id: "c_neha", name: "Neha Sharma", email: "neha.sharma@edunext.in", city: "Delhi NCR", initials: "NS" },
];

export const TEAM = {
  sales: [
    { id: "s_vikram", name: "Vikram Joshi", email: "vikram.j@edunext.in" },
    { id: "s_anita", name: "Anita Kapoor", email: "anita.k@edunext.in" },
  ],
  billing: [
    { id: "b_suresh", name: "Suresh Patil", email: "suresh.p@edunext.in" },
  ],
  head: [
    { id: "h_meera", name: "Meera Krishnan", email: "meera.k@edunext.in" },
  ],
};

const today = new Date();
const daysAgo = (n) => new Date(today.getTime() - n * 86400000).toISOString();
const daysAhead = (n) => new Date(today.getTime() + n * 86400000).toISOString();

const buildStages = (statusMap = {}, dataMap = {}) =>
  STAGES.map((s, idx) => {
    const status = statusMap[s.id] || "not_started";
    return {
      id: s.id,
      name: s.name,
      status,
      startedAt: status !== "not_started" ? daysAgo(60 - idx * 3) : null,
      completedAt: status === "completed" ? daysAgo(58 - idx * 3) : null,
      completedBy: status === "completed" ? "Priya Iyer" : null,
      data: dataMap[s.id] || {},
    };
  });

// Helper: build "everything completed up to X" pattern
const completedUntil = (stageId) => {
  const idx = STAGES.findIndex((s) => s.id === stageId);
  const map = {};
  STAGES.forEach((s, i) => {
    if (i < idx) map[s.id] = "completed";
    else if (i === idx) map[s.id] = "in_progress";
  });
  return map;
};

// PROJECT 1: Delhi Public School Bangalore South — Active, in Data Migration
const proj1 = {
  id: "p_dps_blr",
  schoolName: "Delhi Public School — Bangalore South",
  city: "Bengaluru",
  contactName: "Dr. Anand Rao",
  contactEmail: "principal@dpsblrsouth.edu.in",
  contactPhone: "+91 98450 12345",
  contractValue: 2850000,
  modules: ["Admissions", "Fees", "Academics", "Examinations", "Attendance", "Parent Portal", "Timetable"],
  goLiveDate: daysAhead(28),
  notes: "Premium account. CXO-level visibility. Phased rollout requested.",
  createdBy: "Vikram Joshi",
  createdAt: daysAgo(75),
  priority: "high",
  consultantId: "c_priya",
  stages: buildStages(completedUntil("data_migration"), {
    sales_handoff: { contractValue: 2850000, modules: ["Admissions", "Fees", "Academics"], notes: "Premium." },
    billing_approval: { poNumber: "PO-DPS-2026-0142", billingEntity: "DPS Society", invoiceStatus: "Paid", approvedBy: "Suresh Patil" },
    assignment: { assignedBy: "Meera Krishnan", priority: "high", consultantId: "c_priya" },
    project_planning: { milestones: [
      { id: "m1", task: "Requirement Walkthrough", start: daysAgo(60), end: daysAgo(55) },
      { id: "m2", task: "Data Collection Drive", start: daysAgo(54), end: daysAgo(40) },
      { id: "m3", task: "Migration Execution", start: daysAgo(39), end: daysAhead(5) },
      { id: "m4", task: "UAT & Sign-off", start: daysAhead(6), end: daysAhead(20) },
    ] },
    kickoff: { date: daysAgo(50), attendees: "Dr. Anand Rao, Mrs. Sunita (VP), IT team", agenda: "Scope, timeline, governance", momUploaded: true },
    plan_sharing: { sharedOn: daysAgo(48), schoolAcknowledged: true, ackOn: daysAgo(46) },
    data_requirements: { checklist: DATA_CHECKLIST_ITEMS.map((item, i) => ({
      item, uploaded: i < 8, remarks: i < 8 ? "Received" : "Pending from school",
    })) },
    data_migration: { modules: MIGRATION_MODULES.map((m, i) => ({
      module: m, completion: [100, 100, 75, 60, 40, 20, 0][i] ?? 0,
    })) },
  }),
  comments: [
    { id: "cm1", author: "Priya Iyer", role: "consultant", text: "Migration on track for Admissions & Fees. Academics needs more sample data.", createdAt: daysAgo(3) },
    { id: "cm2", author: "Meera Krishnan", role: "head", text: "Good progress. Push for UAT readiness by month-end.", createdAt: daysAgo(2) },
  ],
  documents: [
    { id: "d1", name: "DPS_Contract_Signed.pdf", stageId: "sales_handoff", size: "1.2 MB", uploadedBy: "Vikram Joshi", uploadedAt: daysAgo(70) },
    { id: "d2", name: "Kickoff_MOM.docx", stageId: "kickoff", size: "240 KB", uploadedBy: "Priya Iyer", uploadedAt: daysAgo(50) },
    { id: "d3", name: "Project_Plan_v2.xlsx", stageId: "project_planning", size: "180 KB", uploadedBy: "Priya Iyer", uploadedAt: daysAgo(48) },
  ],
  expenses: [
    { id: "e1", projectId: "p_dps_blr", stageId: "onsite_execution", category: "Travel", amount: 8500, date: daysAgo(20), billRef: "TKT-AI234", status: "Approved", submittedBy: "c_priya", notes: "BLR-DEL-BLR" },
    { id: "e2", projectId: "p_dps_blr", stageId: "onsite_execution", category: "Hotel", amount: 14200, date: daysAgo(18), billRef: "HTL-7821", status: "Reimbursed", submittedBy: "c_priya", notes: "3 nights" },
    { id: "e3", projectId: "p_dps_blr", stageId: "onsite_execution", category: "Food", amount: 3400, date: daysAgo(17), billRef: "MISC-44", status: "Pending", submittedBy: "c_priya", notes: "Daily meals" },
  ],
};

// PROJECT 2: Loyola School Chennai — Late stage (Sign-off pending)
const proj2 = {
  id: "p_loyola_che",
  schoolName: "Loyola School Chennai",
  city: "Chennai",
  contactName: "Fr. Joseph Antony",
  contactEmail: "principal@loyolachennai.edu",
  contactPhone: "+91 98410 56781",
  contractValue: 1650000,
  modules: ["Admissions", "Fees", "Library", "Communication"],
  goLiveDate: daysAhead(7),
  notes: "Catholic management trust. Heritage institution.",
  createdBy: "Anita Kapoor",
  createdAt: daysAgo(110),
  priority: "medium",
  consultantId: "c_arjun",
  stages: buildStages(completedUntil("school_signoff"), {
    sales_handoff: { contractValue: 1650000 },
    billing_approval: { poNumber: "PO-LOY-2025-0087", billingEntity: "Loyola Trust", invoiceStatus: "Paid" },
    assignment: { priority: "medium", consultantId: "c_arjun" },
    onsite_execution: { logs: [
      { date: daysAgo(25), tasks: "Setup admin users, training session 1", issues: "Wi-Fi instability", feedback: "Engaging session", signoff: true },
      { date: daysAgo(24), tasks: "Fee module training", issues: "None", feedback: "Smooth", signoff: true },
    ] },
    school_signoff: {},
  }),
  comments: [
    { id: "cm3", author: "Arjun Mehta", role: "consultant", text: "Awaiting Father's signature on physical sign-off form.", createdAt: daysAgo(1) },
  ],
  documents: [
    { id: "d4", name: "Loyola_Handover_Report.pdf", stageId: "handover_meeting", size: "2.4 MB", uploadedBy: "Arjun Mehta", uploadedAt: daysAgo(5) },
  ],
  expenses: [
    { id: "e4", projectId: "p_loyola_che", stageId: "onsite_execution", category: "Travel", amount: 6700, date: daysAgo(28), billRef: "TKT-9X44", status: "Reimbursed", submittedBy: "c_arjun", notes: "Train MAS" },
    { id: "e5", projectId: "p_loyola_che", stageId: "onsite_execution", category: "Hotel", amount: 11400, date: daysAgo(26), billRef: "HTL-CHN-22", status: "Reimbursed", submittedBy: "c_arjun" },
  ],
};

// PROJECT 3: Vibgyor High Pune — Mid-stage, in kickoff/planning
const proj3 = {
  id: "p_vibgyor_pun",
  schoolName: "Vibgyor High — Pune Balewadi",
  city: "Pune",
  contactName: "Mrs. Shalini Deshmukh",
  contactEmail: "shalini.d@vibgyorhigh.in",
  contactPhone: "+91 98220 33456",
  contractValue: 1980000,
  modules: ["Admissions", "Fees", "Academics", "Attendance", "Transport", "HR & Payroll"],
  goLiveDate: daysAhead(75),
  notes: "Chain school — playbook applies. Standard rollout.",
  createdBy: "Vikram Joshi",
  createdAt: daysAgo(35),
  priority: "medium",
  consultantId: "c_kavya",
  stages: buildStages(completedUntil("plan_sharing"), {
    sales_handoff: { contractValue: 1980000 },
    billing_approval: { poNumber: "PO-VIB-2026-0011", billingEntity: "Vibgyor Group", invoiceStatus: "Partial" },
    assignment: { priority: "medium", consultantId: "c_kavya" },
    project_planning: { milestones: [
      { id: "m1", task: "Discovery", start: daysAgo(20), end: daysAgo(15) },
      { id: "m2", task: "Migration", start: daysAgo(14), end: daysAhead(30) },
      { id: "m3", task: "Training", start: daysAhead(31), end: daysAhead(60) },
    ] },
    kickoff: { date: daysAgo(12), attendees: "Mrs. Shalini, IT lead, Academic coord.", agenda: "Phased plan walkthrough" },
    plan_sharing: { sharedOn: daysAgo(10), schoolAcknowledged: true },
  }),
  comments: [],
  documents: [],
  expenses: [],
};

// PROJECT 4: St. Xavier's Mumbai — Just assigned, planning starts
const proj4 = {
  id: "p_xaviers_mum",
  schoolName: "St. Xavier's High School — Mumbai",
  city: "Mumbai",
  contactName: "Br. Dominic Pereira",
  contactEmail: "office@xaviersmumbai.org",
  contactPhone: "+91 98200 11223",
  contractValue: 2200000,
  modules: ["Admissions", "Fees", "Academics", "Library", "Examinations"],
  goLiveDate: daysAhead(120),
  notes: "Long sales cycle. Conservative buyer. Insist on monthly steering.",
  createdBy: "Anita Kapoor",
  createdAt: daysAgo(12),
  priority: "high",
  consultantId: "c_arjun",
  stages: buildStages(completedUntil("project_planning"), {
    sales_handoff: { contractValue: 2200000 },
    billing_approval: { poNumber: "PO-XAV-2026-0034", billingEntity: "St. Xavier's Society", invoiceStatus: "Paid" },
    assignment: { priority: "high", consultantId: "c_arjun" },
  }),
  comments: [],
  documents: [],
  expenses: [],
};

// PROJECT 5: Kendriya Vidyalaya Hyderabad — Brand new, billing pending
const proj5 = {
  id: "p_kv_hyd",
  schoolName: "Kendriya Vidyalaya — Hyderabad",
  city: "Hyderabad",
  contactName: "Mr. Ramesh Naidu",
  contactEmail: "principal@kvhyderabad.gov.in",
  contactPhone: "+91 99490 88776",
  contractValue: 1450000,
  modules: ["Admissions", "Fees", "Academics", "Reports & Analytics"],
  goLiveDate: daysAhead(90),
  notes: "Government tender win. PO formalities under process.",
  createdBy: "Vikram Joshi",
  createdAt: daysAgo(4),
  priority: "low",
  consultantId: null,
  stages: buildStages(completedUntil("billing_approval"), {
    sales_handoff: { contractValue: 1450000 },
    billing_approval: { invoiceStatus: "In Review" },
  }),
  comments: [],
  documents: [],
  expenses: [],
};

export const SEED_PROJECTS = [proj1, proj2, proj3, proj4, proj5];

export const SEED_ACTIVITY = [
  { id: "a1", message: "Priya Iyer updated Data Migration on DPS Bangalore South", actor: "Priya Iyer", createdAt: daysAgo(0.2) },
  { id: "a2", message: "Meera Krishnan assigned St. Xavier's Mumbai to Arjun Mehta", actor: "Meera Krishnan", createdAt: daysAgo(0.5) },
  { id: "a3", message: "Suresh Patil approved billing for KV Hyderabad", actor: "Suresh Patil", createdAt: daysAgo(1) },
  { id: "a4", message: "Arjun Mehta marked Handover Meeting complete on Loyola Chennai", actor: "Arjun Mehta", createdAt: daysAgo(2) },
  { id: "a5", message: "Vikram Joshi created new project: Kendriya Vidyalaya Hyderabad", actor: "Vikram Joshi", createdAt: daysAgo(4) },
];
