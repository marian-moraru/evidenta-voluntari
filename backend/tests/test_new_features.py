"""Tests for QR check-in, announcements, and notifications (new features)."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://voluntar-tracker.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"
SUBUNITATE = "Detașamentul de Pompieri Pitești"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


def _uniq_phone():
    n = uuid.uuid4().int % 100000000
    return f"07{n:08d}"


@pytest.fixture(scope="module")
def ctx(s):
    """Set up: admin id, one volunteer, one activity with enrollment."""
    # admin
    r = s.post(f"{API}/auth/login", json={"pin": "1234"})
    assert r.status_code == 200
    admin_id = r.json()["id"]

    # create volunteer
    r = s.post(f"{API}/volunteers", json={
        "nume": "TEST_QR", "prenume": "V", "telefon": _uniq_phone(),
        "subunitate": SUBUNITATE,
    })
    assert r.status_code == 200
    vol = r.json()
    vid = vol["id"]

    # create activity with volunteer enrolled
    r = s.post(f"{API}/activities", json={
        "titlu": "TEST_QRAct",
        "data": "2026-03-01", "locatie": "Pitești",
        "ora_inceput": "09:00", "ora_sfarsit": "12:00",
        "volunteer_ids": [vid],
    })
    assert r.status_code == 200
    act = r.json()
    aid = act["id"]
    code = act["checkin_code"]

    yield {"admin_id": admin_id, "vid": vid, "aid": aid, "code": code, "vol": vol}

    # cleanup
    s.delete(f"{API}/activities/{aid}")
    s.post(f"{API}/volunteers/bulk-delete", json={"ids": [vid]})


# ---------------- Announcements ----------------
class TestAnnouncements:
    def test_admin_can_post(self, s, ctx):
        r = s.post(f"{API}/announcements", json={
            "title": "TEST_Anunț", "body": "corp",
            "priority": "important", "created_by": ctx["admin_id"],
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["title"] == "TEST_Anunț"
        assert d["priority"] == "important"
        ctx["ann_id"] = d["id"]

        lst = s.get(f"{API}/announcements").json()
        assert any(a["id"] == d["id"] for a in lst)

    def test_volunteer_cannot_post_403(self, s, ctx):
        r = s.post(f"{API}/announcements", json={
            "title": "TEST_Deny", "body": "x",
            "priority": "normal", "created_by": ctx["vid"],
        })
        assert r.status_code == 403

    def test_delete_announcement(self, s, ctx):
        aid = ctx.get("ann_id")
        if not aid:
            pytest.skip("ann not created")
        r = s.delete(f"{API}/announcements/{aid}", params={"by_id": ctx["admin_id"]})
        assert r.status_code == 200


# ---------------- QR Check-in ----------------
class TestQRCheckin:
    def test_qr_invalid_code(self, s, ctx):
        r = s.post(f"{API}/activities/{ctx['aid']}/checkin", json={
            "volunteer_id": ctx["vid"], "code": "999999",
        })
        assert r.status_code == 400

    def test_qr_valid_marks_checked_in(self, s, ctx):
        r = s.post(f"{API}/activities/{ctx['aid']}/checkin", json={
            "volunteer_id": ctx["vid"], "code": ctx["code"],
        })
        assert r.status_code == 200
        assert r.json().get("ok") is True

        # verify via list
        lst = s.get(f"{API}/activities/{ctx['aid']}/checkins").json()
        target = next((it for it in lst if it["volunteer"]["id"] == ctx["vid"]), None)
        assert target is not None
        assert target["enrollment"]["checked_in"] is True
        assert target["enrollment"]["checkin_method"] == "qr"

    def test_qr_idempotent_already(self, s, ctx):
        r = s.post(f"{API}/activities/{ctx['aid']}/checkin", json={
            "volunteer_id": ctx["vid"], "code": ctx["code"],
        })
        assert r.status_code == 200
        assert r.json().get("already") is True

    def test_manual_checkin_toggles(self, s, ctx):
        # currently checked_in True — toggle off
        r = s.post(f"{API}/activities/{ctx['aid']}/manual-checkin", json={
            "volunteer_id": ctx["vid"],
        })
        assert r.status_code == 200
        lst = s.get(f"{API}/activities/{ctx['aid']}/checkins").json()
        target = next(it for it in lst if it["volunteer"]["id"] == ctx["vid"])
        assert target["enrollment"]["checked_in"] is False
        assert target["enrollment"]["checkin_method"] == "manual"

        # toggle back on
        r = s.post(f"{API}/activities/{ctx['aid']}/manual-checkin", json={
            "volunteer_id": ctx["vid"],
        })
        assert r.status_code == 200

    def test_manual_checkin_not_enrolled_404(self, s, ctx):
        r = s.post(f"{API}/activities/{ctx['aid']}/manual-checkin", json={
            "volunteer_id": "nonexistent-id-xyz",
        })
        assert r.status_code == 404

    def test_checkins_list_shape(self, s, ctx):
        r = s.get(f"{API}/activities/{ctx['aid']}/checkins")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        it = data[0]
        assert "enrollment" in it and "volunteer" in it
        assert "checked_in" in it["enrollment"]
        assert "_id" not in it["enrollment"]
        assert "_id" not in it["volunteer"]


# ---------------- Notifications ----------------
class TestNotifications:
    def test_unread_count_after_activity_created(self, s, ctx):
        # Activity was created in ctx — volunteer should have at least 1 notif
        r = s.get(f"{API}/notifications/unread-count/{ctx['vid']}")
        assert r.status_code == 200
        assert r.json()["count"] >= 1

    def test_list_and_mark_read(self, s, ctx):
        r = s.get(f"{API}/notifications/by-volunteer/{ctx['vid']}")
        assert r.status_code == 200
        notifs = r.json()
        assert len(notifs) >= 1
        nid = notifs[0]["id"]

        # unread count before
        before = s.get(f"{API}/notifications/unread-count/{ctx['vid']}").json()["count"]

        r = s.post(f"{API}/notifications/{nid}/mark-read")
        assert r.status_code == 200

        after = s.get(f"{API}/notifications/unread-count/{ctx['vid']}").json()["count"]
        assert after == before - 1

    def test_mark_all_read(self, s, ctx):
        r = s.post(f"{API}/notifications/mark-all-read/{ctx['vid']}")
        assert r.status_code == 200
        r2 = s.get(f"{API}/notifications/unread-count/{ctx['vid']}").json()
        assert r2["count"] == 0
