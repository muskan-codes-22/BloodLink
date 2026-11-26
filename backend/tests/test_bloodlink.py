from datetime import date, timedelta
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.database import init_db
from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_bloodlink.db"
    monkeypatch.setenv("BLOODLINK_DB_PATH", str(db_file))
    init_db(db_path=db_file, seed=True)
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_blood_groups(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    groups = client.get("/api/v1/blood-groups").json()
    assert len(groups) == 8
    codes = {g["group_code"] for g in groups}
    assert codes == {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}


def test_donor_cooldown_and_auto_bag_creation(client):
    today = date.today()
    donor_res = client.post(
        "/api/v1/donors",
        json={
            "full_name": "Test Donor",
            "blood_group_id": 8,  # O-
            "date_of_birth": "1995-05-10",
            "phone": "9998887776",
            "email": "test.donor@example.com",
            "city": "Bengaluru",
            "is_eligible": True,
        },
    )
    assert donor_res.status_code == 201
    donor_id = donor_res.json()["id"]

    # First donation 30 days ago -> succeeds and creates a bag
    first_date = (today - timedelta(days=30)).isoformat()
    d1 = client.post(
        "/api/v1/donations",
        json={
            "donor_id": donor_id,
            "donation_date": first_date,
            "volume_ml": 450,
            "hemoglobin_level": 14.2,
            "component_type": "RBC",
            "screening_status": "passed",
        },
    )
    assert d1.status_code == 201
    assert d1.json()["created_bag"] is not None
    assert d1.json()["created_bag"]["blood_group_id"] == 8

    # Second donation today (only 30 days later) -> blocked by 56-day cooldown
    d2 = client.post(
        "/api/v1/donations",
        json={
            "donor_id": donor_id,
            "donation_date": today.isoformat(),
            "volume_ml": 450,
            "hemoglobin_level": 14.0,
            "component_type": "RBC",
            "screening_status": "passed",
        },
    )
    assert d2.status_code == 400
    assert "cooldown" in d2.json()["detail"].lower()


def test_expiry_sync_excludes_expired_bags(client):
    # Seed data includes BAG-2026-0009 with expiry_date = -5 days
    sync_res = client.post("/api/v1/inventory/sync-expiry")
    assert sync_res.status_code == 200

    expired_bags = client.get("/api/v1/inventory?status=expired").json()
    bag_codes = {b["bag_code"] for b in expired_bags}
    assert "BAG-2026-0009" in bag_codes


def test_fefo_matching_and_atomic_fulfillment(client):
    # Seed request #1 is for A+ Whole Blood (2 units).
    # Available Whole Blood bags in seed:
    # - BAG-2026-0007 (A+, priority 1, expiry +25d)
    # - BAG-2026-0001 (O-, priority 2, expiry +3d)
    # - BAG-2026-0004 (O+, priority 2, expiry +20d)
    preview = client.get("/api/v1/requests/1/match-preview").json()
    assert preview["units_remaining"] == 2
    candidates = preview["candidate_bags"]
    assert len(candidates) == 2
    # Exact match (A+) comes first, then earliest-expiring compatible (O- at +3d before O+ at +20d)
    assert candidates[0]["bag_code"] == "BAG-2026-0007"
    assert candidates[1]["bag_code"] == "BAG-2026-0001"

    # Fulfill request #1
    fulfill = client.post(
        "/api/v1/requests/1/fulfill",
        json={"issued_by": "Unit Test", "allow_partial": True},
    )
    assert fulfill.status_code == 200
    data = fulfill.json()
    assert data["issued_count"] == 2
    assert data["request"]["status"] == "fulfilled"

    # Re-fulfilling must fail
    second_try = client.post(
        "/api/v1/requests/1/fulfill",
        json={"issued_by": "Unit Test", "allow_partial": True},
    )
    assert second_try.status_code == 400

    # Distribution log must contain the 2 issued bags
    distributions = client.get("/api/v1/distributions").json()
    issued_codes = {d["bag_code"] for d in distributions if d["request_id"] == 1}
    assert issued_codes == {"BAG-2026-0007", "BAG-2026-0001"}
