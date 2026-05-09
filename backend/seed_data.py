"""Seed data for EduNext ERP Tracker."""
from datetime import datetime, timezone, timedelta
import uuid


def now_utc():
    return datetime.now(timezone.utc)


def days_ago_iso(n):
    return (now_utc() - timedelta(days=n)).isoformat()


def days_ahead_iso(n):
    return (now_utc() + timedelta(days=n)).isoformat()


# ---------- Stages (17) and Phases (5) ----------
STAGES_DEF = [
    {"id": "sales_handoff", "name": "Sales Handoff", "phase": "initiation"},
    {"id": "billing_approval", "name": "Billing Approval", "phase": "initiation"},
    {"id": "assignment", "name": "Assignment", "phase": "initiation"},
    {"id": "project_planning", "name": "Project Planning", "phase": "planning"},
    {"id": "kickoff", "name": "Kick-off Meeting", "phase": "planning"},
    {"id": "plan_sharing", "name": "Plan Sharing", "phase": "planning"},
    {"id": "data_requirements", "name": "Data Requirements", "phase": "data"},
    {"id": "data_migration", "name": "Data Migration", "phase": "data"},
    {"id": "data_verification", "name": "Data Verification", "phase": "data"},
    {"id": "travel_planning", "name": "Travel Planning", "phase": "execution"},
    {"id": "onsite_execution", "name": "On-site Execution", "phase": "execution"},
    {"id": "tech_support_handover", "name": "Tech Support Handover", "phase": "execution"},
    {"id": "handover_meeting", "name": "Handover Meeting", "phase": "closure"},
    {"id": "school_signoff", "name": "School Sign-off", "phase": "closure"},
    {"id": "certificate_issuance", "name": "Certificate Issuance", "phase": "closure"},
    {"id": "handover_submission", "name": "Handover Submission", "phase": "closure"},
    {"id": "expense_submission", "name": "Expense Submission", "phase": "closure"},
]


# ---------- Users (with passwords for login) ----------
def seed_users():
    """Returns list of user dicts (without password_hash; caller will hash)."""
    return [
        # Implementation Head (admin)
        {"email": "meera@edunext.in", "password": "edunext123", "name": "Meera Krishnan", "role": "head",
         "city": "Bengaluru", "phone": "+91 98000 11111", "initials": "MK", "active": True},
        # Sales
        {"email": "vikram@edunext.in", "password": "edunext123", "name": "Vikram Joshi", "role": "sales",
         "city": "Mumbai", "phone": "+91 98000 22222", "initials": "VJ", "active": True},
        {"email": "anita@edunext.in", "password": "edunext123", "name": "Anita Kapoor", "role": "sales",
         "city": "Delhi NCR", "phone": "+91 98000 33333", "initials": "AK", "active": True},
        # Billing
        {"email": "suresh@edunext.in", "password": "edunext123", "name": "Suresh Patil", "role": "billing",
         "city": "Pune", "phone": "+91 98000 44444", "initials": "SP", "active": True},
        # Consultants
        {"email": "priya@edunext.in", "password": "edunext123", "name": "Priya Iyer", "role": "consultant",
         "city": "Bengaluru", "phone": "+91 98450 12345", "initials": "PI", "active": True},
        {"email": "arjun@edunext.in", "password": "edunext123", "name": "Arjun Mehta", "role": "consultant",
         "city": "Mumbai", "phone": "+91 98201 22334", "initials": "AM", "active": True},
        {"email": "kavya@edunext.in", "password": "edunext123", "name": "Kavya Reddy", "role": "consultant",
         "city": "Hyderabad", "phone": "+91 99490 55667", "initials": "KR", "active": True},
        {"email": "rahul@edunext.in", "password": "edunext123", "name": "Rahul Banerjee", "role": "consultant",
         "city": "Kolkata", "phone": "+91 98301 66778", "initials": "RB", "active": True},
        {"email": "neha@edunext.in", "password": "edunext123", "name": "Neha Sharma", "role": "consultant",
         "city": "Delhi NCR", "phone": "+91 98101 77889", "initials": "NS", "active": False},  # inactive
        # School stakeholders (will be linked to projects after creation)
        {"email": "anand.rao@dpsblrsouth.edu.in", "password": "school123", "name": "Dr. Anand Rao", "role": "school",
         "city": "Bengaluru", "phone": "+91 98450 12345", "initials": "AR", "active": True,
         "school_project_school_name": "Delhi Public School — Bangalore South"},
        {"email": "joseph.antony@loyolachennai.edu", "password": "school123", "name": "Fr. Joseph Antony", "role": "school",
         "city": "Chennai", "phone": "+91 98410 56781", "initials": "JA", "active": True,
         "school_project_school_name": "Loyola School Chennai"},
    ]


# ---------- Modules master (with sub-modules) ----------
def seed_modules():
    return [
        {"name": "Admissions", "description": "End-to-end admissions workflow",
         "sub_modules": [{"name": "Online Enquiry"}, {"name": "Application Form"}, {"name": "Entrance Test"}, {"name": "Offer & Enrollment"}], "active": True},
        {"name": "Fees", "description": "Fee structure, collection, dues",
         "sub_modules": [{"name": "Fee Structure"}, {"name": "Collection"}, {"name": "Reminders"}, {"name": "Concessions"}], "active": True},
        {"name": "Academics", "description": "Curriculum, lesson plans, gradebook",
         "sub_modules": [{"name": "Curriculum"}, {"name": "Lesson Plans"}, {"name": "Gradebook"}, {"name": "Report Cards"}], "active": True},
        {"name": "Examinations", "description": "Exam scheduling, marks, results",
         "sub_modules": [{"name": "Exam Schedule"}, {"name": "Mark Entry"}, {"name": "Result Publication"}], "active": True},
        {"name": "Attendance", "description": "Student & staff attendance",
         "sub_modules": [{"name": "Student Attendance"}, {"name": "Staff Attendance"}, {"name": "Biometric Sync"}], "active": True},
        {"name": "Library", "description": "Book catalogue & circulation",
         "sub_modules": [{"name": "Catalogue"}, {"name": "Circulation"}, {"name": "Returns"}], "active": True},
        {"name": "Transport", "description": "Routes, vehicles, fees",
         "sub_modules": [{"name": "Route Master"}, {"name": "Vehicle Tracking"}, {"name": "Transport Fees"}], "active": True},
        {"name": "HR & Payroll", "description": "Staff records & payroll",
         "sub_modules": [{"name": "Staff Master"}, {"name": "Payroll"}, {"name": "Leave Management"}, {"name": "Appraisals"}], "active": True},
        {"name": "Timetable", "description": "Class scheduling",
         "sub_modules": [{"name": "Class Timetable"}, {"name": "Teacher Allocation"}, {"name": "Substitution"}], "active": True},
        {"name": "Parent Portal", "description": "Parent-facing app & web",
         "sub_modules": [{"name": "Profile & Login"}, {"name": "Notifications"}, {"name": "Fee Payment"}], "active": True},
        {"name": "Communication", "description": "Email, SMS, in-app messaging",
         "sub_modules": [{"name": "Email Templates"}, {"name": "SMS Gateway"}, {"name": "Announcements"}], "active": True},
        {"name": "Reports & Analytics", "description": "Dashboards & reports",
         "sub_modules": [{"name": "Standard Reports"}, {"name": "Custom Reports"}, {"name": "Dashboards"}], "active": True},
    ]


# ---------- Project builder ----------
def build_stages(completed_until_id, data_overrides=None):
    """Return stages list with everything completed up to (and including) given id, then in_progress on next."""
    data_overrides = data_overrides or {}
    stages = []
    completed_idx = next((i for i, s in enumerate(STAGES_DEF) if s["id"] == completed_until_id), -1)
    for i, sd in enumerate(STAGES_DEF):
        if i < completed_idx:
            status = "completed"
        elif i == completed_idx:
            status = "in_progress"
        else:
            status = "not_started"
        stages.append({
            "id": sd["id"],
            "name": sd["name"],
            "status": status,
            "started_at": days_ago_iso(60 - i * 3) if status != "not_started" else None,
            "completed_at": days_ago_iso(58 - i * 3) if status == "completed" else None,
            "completed_by": "Priya Iyer" if status == "completed" else None,
            "data": data_overrides.get(sd["id"], {}),
        })
    return stages


def seed_projects(user_lookup_by_email, module_lookup_by_name):
    """user_lookup_by_email: dict email->user. module_lookup_by_name: dict name->module."""
    def consultant(email):
        return user_lookup_by_email[email]["id"]

    def module_id(name):
        return module_lookup_by_name[name]["id"]

    def stakeholder(name, role, email, phone, primary=False, financial=False):
        return {"id": str(uuid.uuid4()), "name": name, "role": role, "email": email,
                "phone": phone, "primary": primary, "financial_access": financial}

    def project_modules(modules_with_subs):
        """modules_with_subs: list of (module_name, [sub_module_names], start_offset, end_offset)"""
        result = []
        for m_name, subs, s_off, e_off in modules_with_subs:
            mod = module_lookup_by_name[m_name]
            sub_objs = []
            for sub_name in subs:
                sub_objs.append({
                    "name": sub_name,
                    "start_date": days_ahead_iso(s_off),
                    "end_date": days_ahead_iso(e_off),
                    "status": "not_started",
                })
            result.append({
                "module_id": mod["id"],
                "module_name": m_name,
                "start_date": days_ahead_iso(s_off),
                "end_date": days_ahead_iso(e_off),
                "sub_modules": sub_objs,
            })
        return result

    p1 = {
        "school_name": "Delhi Public School — Bangalore South",
        "city": "Bengaluru",
        "contract_value": 2850000,
        "go_live_date": days_ahead_iso(28),
        "notes": "Premium account. CXO-level visibility. Phased rollout requested.",
        "priority": "high",
        "consultant_id": consultant("priya@edunext.in"),
        "created_by": user_lookup_by_email["vikram@edunext.in"]["id"],
        "created_at": days_ago_iso(75),
        "stakeholders": [
            stakeholder("Dr. Anand Rao", "Principal", "anand.rao@dpsblrsouth.edu.in", "+91 98450 12345", primary=True, financial=True),
            stakeholder("Mrs. Sunita Kulkarni", "Vice Principal", "sunita.k@dpsblrsouth.edu.in", "+91 98450 22345", financial=False),
            stakeholder("Mr. Ravi Kumar", "IT Head", "ravi.k@dpsblrsouth.edu.in", "+91 98450 32345", financial=False),
            stakeholder("Mr. Subhash Gupta", "Accounts Manager", "subhash@dpsblrsouth.edu.in", "+91 98450 42345", financial=True),
        ],
        "modules": project_modules([
            ("Admissions", ["Online Enquiry", "Application Form", "Offer & Enrollment"], -60, -20),
            ("Fees", ["Fee Structure", "Collection"], -50, -10),
            ("Academics", ["Curriculum", "Gradebook"], -30, 20),
            ("Examinations", ["Exam Schedule", "Mark Entry"], 5, 30),
            ("Attendance", ["Student Attendance", "Biometric Sync"], 0, 25),
            ("Parent Portal", ["Profile & Login", "Fee Payment"], 10, 35),
            ("Timetable", ["Class Timetable"], 15, 30),
        ]),
        "stages": build_stages("data_migration", {
            "sales_handoff": {"contract_value": 2850000, "notes": "Premium."},
            "billing_approval": {"po_number": "PO-DPS-2026-0142", "billing_entity": "DPS Society", "invoice_status": "Paid", "approved_by": "Suresh Patil"},
            "assignment": {"assigned_by": "Meera Krishnan", "priority": "high"},
            "project_planning": {"milestones": [
                {"id": str(uuid.uuid4()), "task": "Requirement Walkthrough", "start": days_ago_iso(60), "end": days_ago_iso(55)},
                {"id": str(uuid.uuid4()), "task": "Data Collection Drive", "start": days_ago_iso(54), "end": days_ago_iso(40)},
                {"id": str(uuid.uuid4()), "task": "Migration Execution", "start": days_ago_iso(39), "end": days_ahead_iso(5)},
                {"id": str(uuid.uuid4()), "task": "UAT & Sign-off", "start": days_ahead_iso(6), "end": days_ahead_iso(20)},
            ]},
            "kickoff": {"date": days_ago_iso(50), "attendees": "Dr. Anand Rao, Mrs. Sunita (VP), IT team",
                        "agenda": "Scope, timeline, governance", "mom_uploaded": True},
            "plan_sharing": {"shared_on": days_ago_iso(48), "school_acknowledged": True, "ack_on": days_ago_iso(46)},
            "data_migration": {"modules": [
                {"module": "Admissions", "completion": 100},
                {"module": "Fees", "completion": 100},
                {"module": "Academics", "completion": 75},
                {"module": "HR & Payroll", "completion": 60},
                {"module": "Timetable", "completion": 40},
                {"module": "Library", "completion": 20},
                {"module": "Transport", "completion": 0},
            ]},
        }),
        "comments": [
            {"id": str(uuid.uuid4()), "author": "Priya Iyer", "role": "consultant",
             "text": "Migration on track for Admissions & Fees. Academics needs more sample data.", "created_at": days_ago_iso(3)},
            {"id": str(uuid.uuid4()), "author": "Meera Krishnan", "role": "head",
             "text": "Good progress. Push for UAT readiness by month-end.", "created_at": days_ago_iso(2)},
        ],
        "expenses": [
            {"id": str(uuid.uuid4()), "stage_id": "onsite_execution", "category": "Travel", "amount": 8500,
             "date": days_ago_iso(20), "bill_ref": "TKT-AI234", "status": "Approved",
             "submitted_by": consultant("priya@edunext.in"), "notes": "BLR-DEL-BLR"},
            {"id": str(uuid.uuid4()), "stage_id": "onsite_execution", "category": "Hotel", "amount": 14200,
             "date": days_ago_iso(18), "bill_ref": "HTL-7821", "status": "Reimbursed",
             "submitted_by": consultant("priya@edunext.in"), "notes": "3 nights"},
            {"id": str(uuid.uuid4()), "stage_id": "onsite_execution", "category": "Food", "amount": 3400,
             "date": days_ago_iso(17), "bill_ref": "MISC-44", "status": "Pending",
             "submitted_by": consultant("priya@edunext.in"), "notes": "Daily meals"},
        ],
        "data_collection": [],
    }

    p2 = {
        "school_name": "Loyola School Chennai",
        "city": "Chennai",
        "contract_value": 1650000,
        "go_live_date": days_ahead_iso(7),
        "notes": "Catholic management trust. Heritage institution.",
        "priority": "medium",
        "consultant_id": consultant("arjun@edunext.in"),
        "created_by": user_lookup_by_email["anita@edunext.in"]["id"],
        "created_at": days_ago_iso(110),
        "stakeholders": [
            stakeholder("Fr. Joseph Antony", "Principal", "joseph.antony@loyolachennai.edu", "+91 98410 56781", primary=True, financial=True),
            stakeholder("Mrs. Sheela Mathews", "Academic Head", "sheela.m@loyolachennai.edu", "+91 98410 66781"),
            stakeholder("Mr. Tony D'Souza", "IT Lead", "tony.d@loyolachennai.edu", "+91 98410 76781"),
        ],
        "modules": project_modules([
            ("Admissions", ["Application Form", "Offer & Enrollment"], -90, -50),
            ("Fees", ["Fee Structure", "Collection"], -80, -30),
            ("Library", ["Catalogue", "Circulation"], -40, 0),
            ("Communication", ["Email Templates", "Announcements"], -20, 5),
        ]),
        "stages": build_stages("school_signoff", {
            "billing_approval": {"po_number": "PO-LOY-2025-0087", "billing_entity": "Loyola Trust", "invoice_status": "Paid"},
            "onsite_execution": {"logs": [
                {"id": str(uuid.uuid4()), "date": days_ago_iso(25), "tasks": "Setup admin users, training session 1",
                 "issues": "Wi-Fi instability", "feedback": "Engaging session", "signoff": True},
                {"id": str(uuid.uuid4()), "date": days_ago_iso(24), "tasks": "Fee module training",
                 "issues": "None", "feedback": "Smooth", "signoff": True},
            ]},
        }),
        "comments": [],
        "expenses": [
            {"id": str(uuid.uuid4()), "stage_id": "onsite_execution", "category": "Travel", "amount": 6700,
             "date": days_ago_iso(28), "bill_ref": "TKT-9X44", "status": "Reimbursed",
             "submitted_by": consultant("arjun@edunext.in"), "notes": "Train MAS"},
            {"id": str(uuid.uuid4()), "stage_id": "onsite_execution", "category": "Hotel", "amount": 11400,
             "date": days_ago_iso(26), "bill_ref": "HTL-CHN-22", "status": "Reimbursed",
             "submitted_by": consultant("arjun@edunext.in"), "notes": ""},
        ],
        "data_collection": [],
    }

    p3 = {
        "school_name": "Vibgyor High — Pune Balewadi",
        "city": "Pune",
        "contract_value": 1980000,
        "go_live_date": days_ahead_iso(75),
        "notes": "Chain school — playbook applies. Standard rollout.",
        "priority": "medium",
        "consultant_id": consultant("kavya@edunext.in"),
        "created_by": user_lookup_by_email["vikram@edunext.in"]["id"],
        "created_at": days_ago_iso(35),
        "stakeholders": [
            stakeholder("Mrs. Shalini Deshmukh", "Principal", "shalini.d@vibgyorhigh.in", "+91 98220 33456", primary=True, financial=True),
            stakeholder("Mr. Suresh More", "Operations Head", "suresh.m@vibgyorhigh.in", "+91 98220 43456"),
        ],
        "modules": project_modules([
            ("Admissions", ["Online Enquiry", "Application Form"], 0, 30),
            ("Fees", ["Fee Structure", "Collection", "Reminders"], 5, 40),
            ("Academics", ["Curriculum"], 15, 60),
            ("Attendance", ["Student Attendance"], 20, 50),
            ("Transport", ["Route Master", "Vehicle Tracking"], 10, 45),
            ("HR & Payroll", ["Staff Master", "Payroll"], 25, 70),
        ]),
        "stages": build_stages("plan_sharing", {
            "kickoff": {"date": days_ago_iso(12), "attendees": "Mrs. Shalini, IT lead", "agenda": "Phased plan walkthrough"},
            "plan_sharing": {"shared_on": days_ago_iso(10), "school_acknowledged": True},
        }),
        "comments": [],
        "expenses": [],
        "data_collection": [],
    }

    p4 = {
        "school_name": "St. Xavier's High School — Mumbai",
        "city": "Mumbai",
        "contract_value": 2200000,
        "go_live_date": days_ahead_iso(120),
        "notes": "Long sales cycle. Conservative buyer.",
        "priority": "high",
        "consultant_id": consultant("arjun@edunext.in"),
        "created_by": user_lookup_by_email["anita@edunext.in"]["id"],
        "created_at": days_ago_iso(12),
        "stakeholders": [
            stakeholder("Br. Dominic Pereira", "Principal", "office@xaviersmumbai.org", "+91 98200 11223", primary=True, financial=True),
        ],
        "modules": project_modules([
            ("Admissions", ["Application Form"], 30, 90),
            ("Fees", ["Fee Structure"], 30, 90),
            ("Academics", ["Curriculum", "Gradebook"], 45, 110),
            ("Library", ["Catalogue"], 60, 100),
            ("Examinations", ["Exam Schedule"], 70, 110),
        ]),
        "stages": build_stages("project_planning", {
            "billing_approval": {"po_number": "PO-XAV-2026-0034", "billing_entity": "St. Xavier's Society", "invoice_status": "Paid"},
        }),
        "comments": [],
        "expenses": [],
        "data_collection": [],
    }

    p5 = {
        "school_name": "Kendriya Vidyalaya — Hyderabad",
        "city": "Hyderabad",
        "contract_value": 1450000,
        "go_live_date": days_ahead_iso(90),
        "notes": "Government tender win. PO formalities under process.",
        "priority": "low",
        "consultant_id": None,
        "created_by": user_lookup_by_email["vikram@edunext.in"]["id"],
        "created_at": days_ago_iso(4),
        "stakeholders": [
            stakeholder("Mr. Ramesh Naidu", "Principal", "principal@kvhyderabad.gov.in", "+91 99490 88776", primary=True, financial=True),
        ],
        "modules": project_modules([
            ("Admissions", ["Application Form"], 30, 80),
            ("Fees", ["Fee Structure"], 30, 80),
            ("Academics", ["Curriculum"], 45, 90),
            ("Reports & Analytics", ["Standard Reports"], 60, 90),
        ]),
        "stages": build_stages("billing_approval", {
            "billing_approval": {"invoice_status": "In Review"},
        }),
        "comments": [],
        "expenses": [],
        "data_collection": [],
    }

    return [p1, p2, p3, p4, p5]


def seed_activities(projects):
    return [
        {"id": str(uuid.uuid4()), "message": "Priya Iyer updated Data Migration on DPS Bangalore South",
         "actor": "Priya Iyer", "created_at": days_ago_iso(0.2)},
        {"id": str(uuid.uuid4()), "message": "Meera Krishnan assigned St. Xavier's Mumbai to Arjun Mehta",
         "actor": "Meera Krishnan", "created_at": days_ago_iso(0.5)},
        {"id": str(uuid.uuid4()), "message": "Suresh Patil approved billing for KV Hyderabad",
         "actor": "Suresh Patil", "created_at": days_ago_iso(1)},
        {"id": str(uuid.uuid4()), "message": "Arjun Mehta marked Handover Meeting complete on Loyola Chennai",
         "actor": "Arjun Mehta", "created_at": days_ago_iso(2)},
        {"id": str(uuid.uuid4()), "message": "Vikram Joshi created new project: Kendriya Vidyalaya Hyderabad",
         "actor": "Vikram Joshi", "created_at": days_ago_iso(4)},
    ]
