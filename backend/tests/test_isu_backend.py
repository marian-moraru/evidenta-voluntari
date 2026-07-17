"""Backend tests for ISU Argeș Evidența Voluntari."""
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


@pytest.fixture(scope="module")
def created_ids():
    return {"volunteers": [], "activities": [], "shifts": []}


def _uniq_phone():
    n = uuid.uuid4().int % 100000000
    return f"07{n:08d}"


# ---------------- Auth ----------------
class TestAuth:
    def test_login_admin_1234(self, s):
        r = s.post(f"{API}/auth/login", json={"pin": "1234"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["rol"] == "admin"
        assert data["pin"] == "1234"
        assert "_id" not in data

    def test_login_invalid_pin_404(self, s):
        r = s.post(f"{API}/auth/login", json={"pin": "0000"})
        # Might return 404 if not existing
        assert r.status_code in (404, 403)

    def test_login_bad_format_400(self, s):
        r = s.post(f"{API}/auth/login", json={"pin": "12"})
        assert r.status_code in (400, 422)


# ---------------- Volunteers ----------------
class TestVolunteers:
    def test_create_volunteer_auto_pin(self, s, created_ids):
        payload = {
            "nume": "TEST_Popescu",
            "prenume": "Ion",
            "telefon": _uniq_phone(),
            "subunitate": SUBUNITATE,
            "curs_stingere": True,
            "modul_1": True,
        }
        r = s.post(f"{API}/volunteers", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "pin" in d and len(d["pin"]) == 4 and d["pin"].isdigit()
        assert d["nume"] == "TEST_Popescu"
        assert d["rol"] == "voluntar"
        assert "_id" not in d
        created_ids["volunteers"].append(d["id"])

    def test_create_invalid_phone_422(self, s):
        r = s.post(f"{API}/volunteers", json={
            "nume": "TEST_X", "prenume": "Y", "telefon": "12345",
            "subunitate": SUBUNITATE,
        })
        assert r.status_code == 422

    def test_list_volunteers(self, s, created_ids):
        r = s.get(f"{API}/volunteers")
        assert r.status_code == 200
        ids = [v["id"] for v in r.json()]
        assert created_ids["volunteers"][0] in ids

    def test_update_volunteer(self, s, created_ids):
        vid = created_ids["volunteers"][0]
        r = s.put(f"{API}/volunteers/{vid}", json={"status": "activ", "curs_stingere": True})
        assert r.status_code == 200
        assert r.json()["curs_stingere"] is True

    def test_bulk_delete_and_verify(self, s):
        # create two throwaway volunteers
        ids = []
        for _ in range(2):
            r = s.post(f"{API}/volunteers", json={
                "nume": "TEST_Del", "prenume": "Z", "telefon": _uniq_phone(),
                "subunitate": SUBUNITATE,
            })
            assert r.status_code == 200
            ids.append(r.json()["id"])
        r = s.post(f"{API}/volunteers/bulk-delete", json={"ids": ids})
        assert r.status_code == 200
        assert r.json()["deleted"] == 2
        # verify
        remaining = [v["id"] for v in s.get(f"{API}/volunteers").json()]
        for i in ids:
            assert i not in remaining


# ---------------- Activities ----------------
class TestActivities:
    def test_create_activity_with_volunteers(self, s, created_ids):
        vid = created_ids["volunteers"][0]
        payload = {
            "titlu": "TEST_Curs",
            "data": "2026-02-01",
            "locatie": "Pitești",
            "ora_inceput": "09:00",
            "ora_sfarsit": "13:00",
            "volunteer_ids": [vid],
        }
        r = s.post(f"{API}/activities", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert vid in d["volunteer_ids"]
        created_ids["activities"].append(d["id"])

    def test_finalize_activity_increments_hours(self, s, created_ids):
        aid = created_ids["activities"][0]
        vid = created_ids["volunteers"][0]
        before = s.get(f"{API}/volunteers").json()
        before_h = next(v["ore_cumulate"] for v in before if v["id"] == vid)
        r = s.put(f"{API}/activities/{aid}", json={"status": "Finalizată"})
        assert r.status_code == 200
        assert r.json()["status"] == "Finalizată"
        after = s.get(f"{API}/volunteers").json()
        after_h = next(v["ore_cumulate"] for v in after if v["id"] == vid)
        assert after_h == before_h + 4.0  # 09:00-13:00


# ---------------- Shifts ----------------
class TestShifts:
    def test_shift_stingere_requires_curs(self, s, created_ids):
        # create volunteer WITHOUT curs
        r = s.post(f"{API}/volunteers", json={
            "nume": "TEST_NoCurs", "prenume": "A", "telefon": _uniq_phone(),
            "subunitate": SUBUNITATE,
        })
        assert r.status_code == 200
        vid = r.json()["id"]
        created_ids["volunteers"].append(vid)
        r = s.post(f"{API}/shifts", json={
            "volunteer_id": vid, "tip_tura": "Autospecială de Stingere",
            "durata_tura": "12 ore", "data_tura": "2026-02-05"
        })
        assert r.status_code == 400

    def test_shift_24h_only_third_member(self, s, created_ids):
        vid = created_ids["volunteers"][0]
        r = s.post(f"{API}/shifts", json={
            "volunteer_id": vid, "tip_tura": "Autospecială de Stingere",
            "durata_tura": "24 ore", "data_tura": "2026-02-05"
        })
        assert r.status_code == 400

    def test_shift_third_member_requires_modules(self, s):
        r = s.post(f"{API}/volunteers", json={
            "nume": "TEST_NoMod", "prenume": "B", "telefon": _uniq_phone(),
            "subunitate": SUBUNITATE,
        })
        vid = r.json()["id"]
        r = s.post(f"{API}/shifts", json={
            "volunteer_id": vid, "tip_tura": "Ambulanță SMURD B2 ca al treilea membru",
            "durata_tura": "24 ore", "data_tura": "2026-02-05"
        })
        assert r.status_code == 400

    def test_create_valid_shift_and_approve(self, s, created_ids):
        vid = created_ids["volunteers"][0]  # has curs_stingere
        r = s.post(f"{API}/shifts", json={
            "volunteer_id": vid, "tip_tura": "Autospecială de Stingere",
            "durata_tura": "12 ore", "data_tura": "2026-02-06"
        })
        assert r.status_code == 200, r.text
        sid = r.json()["id"]
        assert r.json()["ore_calculate"] == 12
        created_ids["shifts"].append(sid)

        # Approve
        before = next(v["ore_cumulate"] for v in s.get(f"{API}/volunteers").json() if v["id"] == vid)
        r = s.post(f"{API}/shifts/{sid}/approve")
        assert r.status_code == 200
        assert r.json()["status"] == "Confirmată"
        after = next(v["ore_cumulate"] for v in s.get(f"{API}/volunteers").json() if v["id"] == vid)
        assert after == before + 12

    def test_reject_shift(self, s, created_ids):
        vid = created_ids["volunteers"][0]
        r = s.post(f"{API}/shifts", json={
            "volunteer_id": vid, "tip_tura": "Autospecială de Stingere",
            "durata_tura": "12 ore", "data_tura": "2026-02-07"
        })
        sid = r.json()["id"]
        created_ids["shifts"].append(sid)
        r = s.post(f"{API}/shifts/{sid}/reject")
        assert r.status_code == 200
        assert r.json()["status"] == "Respinsă"


# ---------------- Stats ----------------
class TestStats:
    def test_dashboard_stats(self, s):
        r = s.get(f"{API}/stats/dashboard")
        assert r.status_code == 200
        d = r.json()
        for k in ["total_activi", "total_ore", "activitati_finalizate",
                  "medie_ore", "voluntari_noi_30", "rata_participare",
                  "top_voluntari", "chart_lunar"]:
            assert k in d


# ---------------- Cleanup ----------------
class TestCleanup:
    def test_cleanup(self, s, created_ids):
        if created_ids["volunteers"]:
            r = s.post(f"{API}/volunteers/bulk-delete", json={"ids": created_ids["volunteers"]})
            assert r.status_code == 200
        for aid in created_ids["activities"]:
            s.delete(f"{API}/activities/{aid}")
