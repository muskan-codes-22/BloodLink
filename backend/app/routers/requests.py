from typing import Optional
import sqlite3
from fastapi import APIRouter, HTTPException, Query

from app.database import db_transaction, get_connection
from app.models import FulfillRequestPayload, HospitalCreate, HospitalRequestCreate
from app.services.matching_service import fulfill_hospital_request, preview_request_match

router = APIRouter(tags=["Hospitals, Requests & Distribution"])


@router.get("/hospitals")
def list_hospitals():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM hospitals ORDER BY name ASC").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/hospitals", status_code=201)
def create_hospital(payload: HospitalCreate):
    try:
        with db_transaction() as conn:
            cur = conn.execute(
                """
                INSERT INTO hospitals (name, license_no, phone, city, address)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    payload.name.strip(),
                    payload.license_no.strip(),
                    payload.phone.strip(),
                    payload.city.strip(),
                    payload.address.strip(),
                ),
            )
            row = conn.execute("SELECT * FROM hospitals WHERE id = ?", (cur.lastrowid,)).fetchone()
            return dict(row)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"Hospital conflict: {exc}") from exc


@router.get("/requests")
def list_requests(status: Optional[str] = Query(default=None)):
    conn = get_connection()
    try:
        query = """
            SELECT hr.*, h.name AS hospital_name, h.city AS hospital_city, bg.group_code
            FROM hospital_requests hr
            JOIN hospitals h ON hr.hospital_id = h.id
            JOIN blood_groups bg ON hr.blood_group_id = bg.id
        """
        params: list = []
        if status:
            query += " WHERE hr.status = ?"
            params.append(status)
        query += """
            ORDER BY
                CASE hr.status WHEN 'pending' THEN 1 WHEN 'partial' THEN 2 WHEN 'fulfilled' THEN 3 ELSE 4 END,
                CASE hr.urgency WHEN 'critical' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END,
                hr.requested_at DESC
        """
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/requests", status_code=201)
def create_request(payload: HospitalRequestCreate):
    with db_transaction() as conn:
        hospital = conn.execute(
            "SELECT id FROM hospitals WHERE id = ?",
            (payload.hospital_id,),
        ).fetchone()
        if not hospital:
            raise HTTPException(status_code=404, detail="Hospital not found")

        cur = conn.execute(
            """
            INSERT INTO hospital_requests (
                hospital_id, blood_group_id, component_type,
                units_requested, urgency, notes
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.hospital_id,
                payload.blood_group_id,
                payload.component_type,
                payload.units_requested,
                payload.urgency,
                payload.notes,
            ),
        )
        row = conn.execute(
            """
            SELECT hr.*, h.name AS hospital_name, bg.group_code
            FROM hospital_requests hr
            JOIN hospitals h ON hr.hospital_id = h.id
            JOIN blood_groups bg ON hr.blood_group_id = bg.id
            WHERE hr.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
        return dict(row)


@router.get("/requests/{request_id}/match-preview")
def get_match_preview(request_id: int):
    return preview_request_match(request_id)


@router.post("/requests/{request_id}/fulfill")
def fulfill_request(request_id: int, payload: FulfillRequestPayload):
    return fulfill_hospital_request(request_id, payload)


@router.patch("/requests/{request_id}/cancel")
def cancel_request(request_id: int):
    with db_transaction() as conn:
        req = conn.execute(
            "SELECT * FROM hospital_requests WHERE id = ?",
            (request_id,),
        ).fetchone()
        if not req:
            raise HTTPException(status_code=404, detail="Hospital request not found")
        if req["status"] == "fulfilled":
            raise HTTPException(status_code=400, detail="Cannot cancel an already fulfilled request")

        conn.execute(
            "UPDATE hospital_requests SET status = 'cancelled' WHERE id = ?",
            (request_id,),
        )
        updated = conn.execute(
            """
            SELECT hr.*, h.name AS hospital_name, bg.group_code
            FROM hospital_requests hr
            JOIN hospitals h ON hr.hospital_id = h.id
            JOIN blood_groups bg ON hr.blood_group_id = bg.id
            WHERE hr.id = ?
            """,
            (request_id,),
        ).fetchone()
        return dict(updated)


@router.get("/distributions")
def list_distributions():
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT
                bd.*,
                bi.bag_code,
                bi.component_type,
                bi.expiry_date,
                bg.group_code AS bag_blood_group,
                h.name AS hospital_name,
                req_bg.group_code AS requested_blood_group
            FROM blood_distribution bd
            JOIN blood_inventory bi ON bd.inventory_id = bi.id
            JOIN blood_groups bg ON bi.blood_group_id = bg.id
            JOIN hospital_requests hr ON bd.request_id = hr.id
            JOIN hospitals h ON hr.hospital_id = h.id
            JOIN blood_groups req_bg ON hr.blood_group_id = req_bg.id
            ORDER BY bd.issued_at DESC, bd.id DESC
            """
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
