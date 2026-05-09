"""
EduNext ERP Tracker — notifications backend tests (iteration 3)
Covers:
  * GET /api/notifications (scoped, ordered desc)
  * GET /api/notifications/unread-count
  * POST /api/notifications/{id}/read (owner only, 404 for non-owner)
  * POST /api/notifications/read-all
Triggers:
  * comment add (head -> consultant)
  * stage_completed (head completes -> consultant + other heads, actor skipped)
  * assignment (head re-assigns -> newly-assigned consultant)
  * stage_blocked (head blocks -> consultant + heads; unblock generates none)
  * file_uploaded (school -> consultant + heads)
  * file_validated (consultant validates -> uploader)
  * expense_status (head updates -> submitter)
"""
import io
import os
import time
import pytest
import requests

BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL")
            or "https://impl-lifecycle-hub.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

CREDS = {
    "head":       ("meera@edunext.in",            "edunext123"),
    "sales":      ("vikram@edunext.in",           "edunext123"),
    "consultant": ("priya@edunext.in",            "edunext123"),
    "school":     ("anand.rao@dpsblrsouth.edu.in", "school123"),
}


def _login(role):
    s = requests.Session()
    email, pwd = CREDS[role]
    r = s.post(f"{API}/auth/login", json={"email": email, "password": pwd}, timeout=15)
    assert r.status_code == 200, f"login {role} failed: {r.status_code} {r.text}"
    return s, r.json()


@pytest.fixture(scope="module")
def head():
    return _login("head")

@pytest.fixture(scope="module")
def consultant():
    return _login("consultant")

@pytest.fixture(scope="module")
def school():
    return _login("school")

@pytest.fixture(scope="module")
def sales():
    return _login("sales")


def _unread(sess):
    r = sess.get(f"{API}/notifications/unread-count")
    assert r.status_code == 200, r.text
    return r.json()["count"]


def _list(sess, **params):
    r = sess.get(f"{API}/notifications", params=params)
    assert r.status_code == 200, r.text
    return r.json()


# ============ Endpoint shape ============
class TestNotificationEndpoints:
    def test_list_returns_array_for_consultant(self, consultant):
        s, _ = consultant
        items = _list(s)
        assert isinstance(items, list)
        # Each row should have key fields and NOT expose mongo _id
        for it in items:
            assert "_id" not in it
            for k in ("id", "user_id", "type", "title", "message", "created_at", "read_at"):
                assert k in it

    def test_list_ordered_desc_by_created_at(self, consultant):
        s, _ = consultant
        items = _list(s, limit=30)
        if len(items) >= 2:
            assert items[0]["created_at"] >= items[-1]["created_at"]

    def test_list_is_user_scoped(self, consultant, school, head):
        cs, cu = consultant
        ss, su = school
        hs, hu = head
        c_items = _list(cs)
        s_items = _list(ss)
        h_items = _list(hs)
        for it in c_items:
            assert it["user_id"] == cu["id"]
        for it in s_items:
            assert it["user_id"] == su["id"]
        for it in h_items:
            assert it["user_id"] == hu["id"]

    def test_unread_count_returns_int(self, consultant):
        s, _ = consultant
        n = _unread(s)
        assert isinstance(n, int)
        assert n >= 0

    def test_unauthenticated_list_401(self):
        r = requests.get(f"{API}/notifications")
        assert r.status_code in (401, 403)


# ============ Triggers ============
def _consultant_project(consultant_sess, consultant_user):
    projs = consultant_sess.get(f"{API}/projects").json()
    assert projs, "consultant has no projects seeded"
    return projs[0]


class TestCommentTrigger:
    def test_head_comment_notifies_consultant(self, head, consultant):
        hs, hu = head
        cs, cu = consultant
        proj = _consultant_project(cs, cu)
        before = _unread(cs)
        r = hs.post(f"{API}/projects/{proj['id']}/comments",
                    json={"text": "TEST_NOTIF comment from head"})
        assert r.status_code == 200, r.text
        time.sleep(0.5)
        after_items = _list(cs, limit=10)
        assert any(
            it["type"] == "comment" and it["project_id"] == proj["id"]
            and it.get("actor_id") == hu["id"] and it["read_at"] is None
            for it in after_items
        ), f"no new comment notif for consultant; items={after_items[:3]}"
        assert _unread(cs) >= before + 1


class TestStageCompleteTrigger:
    def test_head_completes_stage_actor_skipped(self, head, consultant):
        hs, hu = head
        cs, cu = consultant
        proj = _consultant_project(cs, cu)
        # find a not-completed stage
        stage = next((st for st in proj["stages"] if st["status"] != "completed"), None)
        if not stage:
            pytest.skip("no incomplete stage")
        consultant_before = _unread(cs)
        head_before = _unread(hs)
        r = hs.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/complete")
        assert r.status_code == 200, r.text
        time.sleep(0.5)
        c_items = _list(cs, limit=10)
        assert any(
            it["type"] == "stage_completed" and it["project_id"] == proj["id"]
            for it in c_items
        ), "consultant did not receive stage_completed"
        # Actor (head) should NOT be notified for events they triggered
        # Note: there could be multiple heads. Verify the acting head's count is unchanged.
        assert _unread(hs) == head_before, "actor head should not receive their own stage_completed notif"
        assert _unread(cs) >= consultant_before + 1


class TestStageBlockTrigger:
    def test_block_generates_unblock_does_not(self, head, consultant):
        hs, _ = head
        cs, cu = consultant
        proj = _consultant_project(cs, cu)
        stage = next((st for st in proj["stages"] if st["status"] != "completed"), proj["stages"][0])
        before = _unread(cs)
        r = hs.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/block")
        assert r.status_code == 200, r.text
        time.sleep(0.5)
        items = _list(cs, limit=10)
        assert any(
            it["type"] == "stage_blocked" and it["project_id"] == proj["id"]
            for it in items
        ), "consultant did not receive stage_blocked"
        after_block = _unread(cs)
        assert after_block >= before + 1
        # Unblock should NOT generate a new notif
        r2 = hs.post(f"{API}/projects/{proj['id']}/stages/{stage['id']}/block")
        assert r2.status_code == 200
        time.sleep(0.5)
        after_unblock = _unread(cs)
        assert after_unblock == after_block, (
            f"unblock unexpectedly generated notif: before={after_block} after={after_unblock}"
        )


class TestAssignmentTrigger:
    def test_reassign_notifies_new_consultant(self, head, consultant):
        hs, _ = head
        cs, cu = consultant
        # log in as a different consultant (arjun) and capture their unread count
        ks = requests.Session()
        r = ks.post(f"{API}/auth/login", json={"email": "arjun@edunext.in", "password": "edunext123"})
        assert r.status_code == 200, r.text
        arjun = r.json()
        # Pick a project NOT assigned to priya AND not assigned to arjun (so we don't
        # disrupt later tests that depend on priya's project list)
        projects = hs.get(f"{API}/projects").json()
        target = next(
            (p for p in projects
             if p.get("consultant_id") not in (arjun["id"], cu["id"])),
            None,
        )
        if target is None:
            # Fall back: pick a non-priya project; restore at end
            target = next((p for p in projects if p.get("consultant_id") != cu["id"]), None)
        assert target, "no candidate project"
        original_consultant = target.get("consultant_id")
        before = _unread(ks)
        r = hs.post(f"{API}/projects/{target['id']}/assign",
                    json={"consultant_id": arjun["id"], "priority": "medium"})
        assert r.status_code == 200, r.text
        time.sleep(0.5)
        items = _list(ks, limit=10)
        assert any(
            it["type"] == "assignment" and it["project_id"] == target["id"]
            for it in items
        ), "newly-assigned consultant did not receive assignment notif"
        assert _unread(ks) >= before + 1
        # Restore original consultant assignment to keep downstream tests stable
        if original_consultant and original_consultant != arjun["id"]:
            hs.post(f"{API}/projects/{target['id']}/assign",
                    json={"consultant_id": original_consultant, "priority": target.get("priority") or "medium"})


class TestFileTriggers:
    def test_school_upload_notifies_consultant_and_heads(self, head, school, consultant):
        hs, _ = head
        ss, su = school
        cs, cu = consultant
        proj = ss.get(f"{API}/projects/{su['school_project_id']}").json()
        if not proj.get("modules"):
            pytest.skip("school project has no modules")
        module_id = proj["modules"][0]["module_id"]

        head_before = _unread(hs)
        # If the school's project is assigned to priya, capture her count too
        track_consultant = proj.get("consultant_id") == cu["id"]
        c_before = _unread(cs) if track_consultant else None

        files = {"file": ("test_notif.txt", io.BytesIO(b"hello notif"), "text/plain")}
        data = {"module_id": module_id, "item_name": "TEST_NOTIF_FILE"}
        r = ss.post(f"{API}/projects/{proj['id']}/files", files=files, data=data)
        assert r.status_code == 200, r.text
        fid = r.json()["id"]
        time.sleep(0.5)

        head_items = _list(hs, limit=10)
        assert any(
            it["type"] == "file_uploaded" and it["project_id"] == proj["id"]
            for it in head_items
        ), "head did not receive file_uploaded"
        assert _unread(hs) >= head_before + 1

        if track_consultant:
            c_items = _list(cs, limit=10)
            assert any(
                it["type"] == "file_uploaded" and it["project_id"] == proj["id"]
                for it in c_items
            ), "assigned consultant did not receive file_uploaded"
            assert _unread(cs) >= c_before + 1

        # Validator: if consultant is assigned use them, else head
        validator_sess, validator_role = (cs, "consultant") if track_consultant else (hs, "head")

        # uploader (school) should be notified after validation
        s_before = _unread(ss)
        r2 = validator_sess.patch(f"{API}/files/{fid}/validate",
                                  json={"validation_status": "valid", "validation_notes": "ok"})
        assert r2.status_code == 200, r2.text
        time.sleep(0.5)
        s_items = _list(ss, limit=10)
        assert any(
            it["type"] == "file_validated" and it["project_id"] == proj["id"]
            for it in s_items
        ), "school uploader did not receive file_validated"
        assert _unread(ss) >= s_before + 1

        # cleanup
        hs.delete(f"{API}/files/{fid}")


class TestExpenseStatusTrigger:
    def test_head_updates_expense_notifies_submitter(self, head, consultant):
        hs, _ = head
        cs, cu = consultant
        proj = _consultant_project(cs, cu)
        # consultant submits
        r = cs.post(f"{API}/projects/{proj['id']}/expenses", json={
            "stage_id": "onsite_execution", "category": "Travel",
            "amount": 555, "date": "2026-01-15", "bill_ref": "TEST_NOTIF",
            "notes": "TEST_NOTIF_EXP",
        })
        assert r.status_code == 200, r.text
        eid = r.json()["id"]
        before = _unread(cs)
        r2 = hs.patch(f"{API}/projects/{proj['id']}/expenses/{eid}",
                      json={"status": "Approved"})
        assert r2.status_code == 200, r2.text
        time.sleep(0.5)
        items = _list(cs, limit=10)
        assert any(
            it["type"] == "expense_status" and it["project_id"] == proj["id"]
            for it in items
        ), "submitter did not receive expense_status"
        assert _unread(cs) >= before + 1


# ============ Mark-read APIs ============
class TestMarkRead:
    def test_owner_can_mark_read_other_cannot(self, consultant, head):
        cs, _ = consultant
        # ensure at least one unread exists by triggering a comment
        hs, _ = head
        proj = cs.get(f"{API}/projects").json()[0]
        hs.post(f"{API}/projects/{proj['id']}/comments", json={"text": "TEST_NOTIF mark read trigger"})
        time.sleep(0.5)
        items = _list(cs, unread_only=True, limit=5)
        if not items:
            pytest.skip("no unread notif to mark")
        nid = items[0]["id"]

        # head cannot mark consultant's notif (404)
        r_other = hs.post(f"{API}/notifications/{nid}/read")
        assert r_other.status_code == 404, f"non-owner should get 404, got {r_other.status_code}"

        before = _unread(cs)
        r = cs.post(f"{API}/notifications/{nid}/read")
        assert r.status_code == 200, r.text
        time.sleep(0.3)
        after = _unread(cs)
        assert after == before - 1, f"unread should decrement by 1: before={before} after={after}"

        # Marking again is idempotent (still 200, but matched_count is 1 since record still exists)
        # Actually backend uses matched_count for 404; record still matches so it returns ok.
        r2 = cs.post(f"{API}/notifications/{nid}/read")
        assert r2.status_code == 200

    def test_mark_read_unknown_id_returns_404(self, consultant):
        cs, _ = consultant
        r = cs.post(f"{API}/notifications/non-existent-id-xyz/read")
        assert r.status_code == 404

    def test_mark_all_read_zeroes_unread(self, consultant, head):
        cs, _ = consultant
        hs, _ = head
        # Generate at least one unread
        proj = cs.get(f"{API}/projects").json()[0]
        hs.post(f"{API}/projects/{proj['id']}/comments", json={"text": "TEST_NOTIF mark-all trigger"})
        time.sleep(0.5)
        assert _unread(cs) >= 1
        r = cs.post(f"{API}/notifications/read-all")
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("ok") is True
        assert "updated" in body
        time.sleep(0.3)
        assert _unread(cs) == 0
