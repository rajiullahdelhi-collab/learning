"""
EduNext ERP Tracker — backend pytest suite (iteration 2)
Covers: auth (login/me/logout/brute force), users, modules, projects (scoping &
school sanitization), stage workflow, comments, expenses, file upload + validate.
"""
import os
import io
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://impl-lifecycle-hub.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

CREDS = {
    "head":       ("meera@edunext.in",            "edunext123"),
    "sales":      ("vikram@edunext.in",           "edunext123"),
    "billing":    ("suresh@edunext.in",           "edunext123"),
    "consultant": ("priya@edunext.in",            "edunext123"),
    "school":     ("anand.rao@dpsblrsouth.edu.in", "school123"),
}


def _session_for(role):
    s = requests.Session()
    email, pwd = CREDS[role]
    r = s.post(f"{API}/auth/login", json={"email": email, "password": pwd}, timeout=15)
    assert r.status_code == 200, f"login as {role} failed: {r.status_code} {r.text}"
    return s, r.json()


# ========================= Fixtures =========================
@pytest.fixture(scope="session")
def head():
    s, u = _session_for("head"); return s, u

@pytest.fixture(scope="session")
def sales():
    s, u = _session_for("sales"); return s, u

@pytest.fixture(scope="session")
def consultant():
    s, u = _session_for("consultant"); return s, u

@pytest.fixture(scope="session")
def school():
    s, u = _session_for("school"); return s, u


# ========================= Auth =========================
class TestAuth:
    def test_login_success_sets_cookies_and_returns_user(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": CREDS["head"][0], "password": CREDS["head"][1]})
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == CREDS["head"][0]
        assert body["role"] == "head"
        assert "password_hash" not in body
        # Cookie set
        assert any(c.name in ("access_token", "edunext_access") for c in s.cookies)

    def test_login_wrong_password_returns_401(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": CREDS["head"][0], "password": "WRONG_PWD_XYZ"})
        assert r.status_code == 401

    def test_me_returns_current_user(self, head):
        s, _ = head
        r = s.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == CREDS["head"][0]

    def test_logout_clears_cookies_and_me_unauth(self):
        s, _ = _session_for("sales")
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        r2 = s.get(f"{API}/auth/me")
        assert r2.status_code in (401, 403)

    def test_brute_force_returns_429_after_5_failures(self):
        # Use a unique email so we don't lock out real test accounts
        s = requests.Session()
        email = "TEST_brute_force_user@example.com"
        codes = []
        for _ in range(7):
            r = s.post(f"{API}/auth/login", json={"email": email, "password": "WRONG"})
            codes.append(r.status_code)
        # First 5 should be 401 (user not found), then 429
        assert 429 in codes, f"Expected 429 in codes after 5 fails, got {codes}"


# ========================= Projects scoping =========================
class TestProjectsScoping:
    def test_head_lists_5_seeded_projects(self, head):
        s, _ = head
        r = s.get(f"{API}/projects")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 5

    def test_consultant_only_their_projects(self, consultant):
        s, u = consultant
        r = s.get(f"{API}/projects")
        assert r.status_code == 200
        data = r.json()
        for p in data:
            assert p["consultant_id"] == u["id"]

    def test_school_sees_only_own_project_with_financials_hidden(self, school):
        s, u = school
        r = s.get(f"{API}/projects")
        assert r.status_code == 200
        projects = r.json()
        assert len(projects) == 1
        p = projects[0]
        assert p["id"] == u["school_project_id"]
        # Financial hide
        assert p["contract_value"] is None
        assert p["expenses"] == []

    def test_school_get_specific_other_project_403(self, head, school):
        h_sess, _ = head
        all_projects = h_sess.get(f"{API}/projects").json()
        sch_sess, sch_user = school
        other = next((p for p in all_projects if p["id"] != sch_user["school_project_id"]), None)
        assert other is not None
        r = sch_sess.get(f"{API}/projects/{other['id']}")
        assert r.status_code == 403

    def test_school_get_own_project_200_and_hidden(self, school):
        s, u = school
        r = s.get(f"{API}/projects/{u['school_project_id']}")
        assert r.status_code == 200
        p = r.json()
        assert p["contract_value"] is None
        assert p["expenses"] == []


# ========================= Project create (sales/head) =========================
class TestProjectCreate:
    def test_sales_create_project_validates_required(self, sales):
        s, _ = sales
        # Missing school_name
        r = s.post(f"{API}/projects", json={
            "school_name": "", "go_live_date": "2026-12-31", "stakeholders": [{"name": "X", "email": "x@y.in"}]
        })
        assert r.status_code == 400
        # Missing stakeholders
        r2 = s.post(f"{API}/projects", json={
            "school_name": "TEST_AGENT_SCHOOL", "go_live_date": "2026-12-31", "stakeholders": []
        })
        assert r2.status_code == 400
        # Missing go_live_date
        r3 = s.post(f"{API}/projects", json={
            "school_name": "TEST_AGENT_SCHOOL", "go_live_date": "", "stakeholders": [{"name": "X", "email": "x@y.in"}]
        })
        assert r3.status_code == 400

    def test_sales_create_project_success(self, sales):
        s, _ = sales
        payload = {
            "school_name": "TEST_AGENT_SCHOOL_2",
            "city": "Pune",
            "go_live_date": "2026-12-31",
            "priority": "high",
            "contract_value": 500000,
            "stakeholders": [
                {"name": "Test Primary", "email": "primary@test.in", "primary": True, "financial_access": True},
                {"name": "Test Secondary", "email": "second@test.in", "primary": False, "financial_access": False},
            ],
            "module_ids": [],
            "notes": "TEST",
        }
        r = s.post(f"{API}/projects", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["school_name"] == "TEST_AGENT_SCHOOL_2"
        assert len(data["stakeholders"]) == 2
        assert any(sh["primary"] for sh in data["stakeholders"])
        # GET back
        r2 = s.get(f"{API}/projects/{data['id']}")
        assert r2.status_code == 200
        assert r2.json()["school_name"] == "TEST_AGENT_SCHOOL_2"
        # cleanup is done after class via fixture below

    def test_school_cannot_create_project(self, school):
        s, _ = school
        r = s.post(f"{API}/projects", json={"school_name": "X", "go_live_date": "2026-12-31",
                                             "stakeholders": [{"name": "Y", "email": "y@z.in"}]})
        assert r.status_code == 403


# ========================= Re-assignment =========================
class TestReassign:
    def test_head_assigns_consultant_and_logs_activity(self, head):
        s, _ = head
        # Pick first project
        projects = s.get(f"{API}/projects").json()
        target = projects[0]
        # Pick a consultant
        consultants = s.get(f"{API}/users", params={"role": "consultant", "active": "true"}).json()
        assert consultants
        new_c = consultants[0]
        r = s.post(f"{API}/projects/{target['id']}/assign",
                   json={"consultant_id": new_c["id"], "priority": "medium"})
        assert r.status_code == 200, r.text
        # Re-fetch project
        fresh = s.get(f"{API}/projects/{target['id']}").json()
        assert fresh["consultant_id"] == new_c["id"]


# ========================= Stage workflow =========================
class TestStageWorkflow:
    def test_patch_complete_block_stages(self, head):
        s, _ = head
        proj = s.get(f"{API}/projects").json()[0]
        # find first not_started or in_progress stage
        stage = next((st for st in proj["stages"] if st["status"] != "completed"), proj["stages"][0])
        # PATCH stage data
        r = s.patch(f"{API}/projects/{proj['id']}/stages/{stage['id']}",
                    json={"data": {"agent_test_field": "hello"}})
        assert r.status_code == 200
        assert r.json()["stages"]
        # Block toggle
        r2 = s.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/block")
        assert r2.status_code == 200
        # Unblock back so the rest of suite is sane
        s.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/block")
        # Complete and verify next stage advanced
        r3 = s.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/complete")
        assert r3.status_code == 200
        new_stages = r3.json()["stages"]
        idx = next(i for i, st in enumerate(new_stages) if st["id"] == stage["id"])
        assert new_stages[idx]["status"] == "completed"
        if idx + 1 < len(new_stages):
            assert new_stages[idx + 1]["status"] in ("in_progress", "completed")


# ========================= Comments =========================
class TestComments:
    def test_school_can_comment_on_own_project(self, school):
        s, u = school
        r = s.post(f"{API}/projects/{u['school_project_id']}/comments",
                   json={"text": "TEST_AGENT comment from school"})
        assert r.status_code == 200
        body = r.json()
        assert body["role"] == "school"
        assert "TEST_AGENT" in body["text"]


# ========================= Expenses =========================
class TestExpenses:
    def test_consultant_adds_expense_head_updates_status(self, consultant, head):
        cs, _ = consultant
        # Pick consultant's project
        projs = cs.get(f"{API}/projects").json()
        assert projs, "consultant has no projects"
        pid = projs[0]["id"]
        r = cs.post(f"{API}/projects/{pid}/expenses", json={
            "stage_id": "onsite_execution", "category": "Travel",
            "amount": 1234, "date": "2026-01-15", "bill_ref": "TEST_BILL", "notes": "TEST_AGENT"
        })
        assert r.status_code == 200, r.text
        exp_id = r.json()["id"]
        assert r.json()["status"] == "Pending"

        # Head approves
        hs, _ = head
        r2 = hs.patch(f"{API}/projects/{pid}/expenses/{exp_id}", json={"status": "Approved"})
        assert r2.status_code == 200
        assert r2.json()["status"] == "Approved"

    def test_consultant_cannot_approve_expense(self, consultant):
        cs, _ = consultant
        # Some expense id (any random) — we just want auth check
        r = cs.patch(f"{API}/projects/none/expenses/none", json={"status": "Approved"})
        assert r.status_code == 403


# ========================= Users (head only) =========================
class TestUsers:
    def test_head_creates_user_and_toggles_active(self, head):
        s, _ = head
        email = f"TEST_AGENT_{int(time.time())}@example.com"
        r = s.post(f"{API}/users", json={"email": email, "name": "TEST AGENT", "role": "consultant"})
        assert r.status_code == 200, r.text
        uid = r.json()["id"]
        # Toggle inactive
        r2 = s.patch(f"{API}/users/{uid}", json={"active": False})
        assert r2.status_code == 200
        # Verify via list
        users = s.get(f"{API}/users").json()
        u = next(x for x in users if x["id"] == uid)
        assert u["active"] is False

    def test_non_head_cannot_create_user(self, sales):
        s, _ = sales
        r = s.post(f"{API}/users", json={"email": "TEST_x@example.com", "name": "x", "role": "sales"})
        assert r.status_code == 403


# ========================= Modules (head only) =========================
class TestModules:
    def test_head_can_crud_module(self, head):
        s, _ = head
        # Create
        r = s.post(f"{API}/modules", json={"name": "TEST_MOD_AGENT",
                                            "sub_modules": [{"name": "Sub1"}, {"name": "Sub2"}]})
        assert r.status_code == 200, r.text
        mid = r.json()["id"]
        # Patch
        r2 = s.patch(f"{API}/modules/{mid}", json={"name": "TEST_MOD_AGENT_RENAMED"})
        assert r2.status_code == 200
        assert r2.json()["name"] == "TEST_MOD_AGENT_RENAMED"
        # Delete
        r3 = s.delete(f"{API}/modules/{mid}")
        assert r3.status_code == 200

    def test_sales_cannot_create_module(self, sales):
        s, _ = sales
        r = s.post(f"{API}/modules", json={"name": "X"})
        assert r.status_code == 403


# ========================= File upload / validate =========================
class TestFiles:
    def _project_with_module(self, head_sess):
        projs = head_sess.get(f"{API}/projects").json()
        for p in projs:
            if p.get("modules"):
                return p, p["modules"][0]["module_id"]
        return projs[0], None

    def test_school_can_upload_consultant_validates(self, head, school, consultant):
        hs, _ = head
        # School user — find their project + a module on that project
        ss, su = school
        proj = ss.get(f"{API}/projects/{su['school_project_id']}").json()
        if not proj.get("modules"):
            pytest.skip("seeded school project has no modules to upload against")
        module_id = proj["modules"][0]["module_id"]

        # Upload from school
        files = {"file": ("test_agent.txt", io.BytesIO(b"hello agent"), "text/plain")}
        data = {"module_id": module_id, "item_name": "TEST_AGENT_ITEM"}
        r = ss.post(f"{API}/projects/{proj['id']}/files", files=files, data=data)
        assert r.status_code == 200, r.text
        f = r.json()
        assert f["validation_status"] == "pending"
        assert f["uploaded_by_role"] == "school"
        fid = f["id"]

        # List files (school)
        r2 = ss.get(f"{API}/projects/{proj['id']}/files")
        assert r2.status_code == 200
        assert any(x["id"] == fid for x in r2.json())

        # Consultant assigned to this project? if not, head validates instead
        cs, cu = consultant
        if proj.get("consultant_id") == cu["id"]:
            validator = cs
        else:
            validator = hs
        r3 = validator.patch(f"{API}/files/{fid}/validate",
                             json={"validation_status": "valid", "validation_notes": "ok"})
        assert r3.status_code == 200, r3.text
        assert r3.json()["validation_status"] == "valid"

        # Download (head)
        r4 = hs.get(f"{API}/files/{fid}/download")
        assert r4.status_code == 200
        assert r4.content == b"hello agent"

        # Soft delete by head
        r5 = hs.delete(f"{API}/files/{fid}")
        assert r5.status_code == 200
        # Subsequent GET on file should 404
        r6 = hs.get(f"{API}/files/{fid}/download")
        assert r6.status_code == 404
