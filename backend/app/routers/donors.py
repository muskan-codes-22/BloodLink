from typing import Optional
import sqlite3
from fastapi import APIRouter, HTTPException, Query

from app.database import db_transaction, get_connection
from app.models import DonationCreate, DonorCreate, DonorUpdate
from app.services.donor_service import DONATION_COOLDOWN_DAYS, record_donation

router = APIRouter(tags=["Donors & Donations"])


@router.get("/donors")
def list_donors(
    blood_group_id: Optional[int] = Query(default=None, ge=1, le=8),
    eligible_only: bool = False,
    search: Optional[str] = None,
):
    conn = get_connection()
    try:
        query = """
            SELECT
                d.*,
                bg.group_code,
                CASE
                    WHEN d.is_eligible = 0 THEN 0
                    WHEN d.last_donation_date IS NULL THEN 1
                    WHEN julianday('now') - julianday(d.last_donation_date) >= ? THEN 1
                    ELSE 0
                END AS can_donate_now
            FROM donors d
            JOIN blood_groups bg ON d.blood_group_id = bg.id
            WHERE 1=1
        """
        params: list = [DONATION_COOLDOWN_DAYS]

        if blood_group_id is not None:
            query += " AND d.blood_group_id = ?"
            params.append(blood_group_id)

        if eligible_only:
            query += (
                " AND d.is_eligible = 1 AND (d.last_donation_date IS NULL "
                "OR julianday('now') - julianday(d.last_donation_date) >= ?)"
            )
            params.append(DONATION_COOLDOWN_DAYS)

        if search:
            query += " AND (d.full_name LIKE ? OR d.city LIKE ? OR d.phone LIKE ?)"
            like_val = f"%{search.strip()}%"
            params.extend([like_val, like_val, like_val])

        query += " ORDER BY d.id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/donors", status_code=201)
def create_donor(payload: DonorCreate):
    try:
        with db_transaction() as conn:
            cur = conn.execute(
                """
                INSERT INTO donors (
                    full_name, blood_group_id, date_of_birth,
                    phone, email, city, is_eligible
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    payload.full_name.strip(),
                    payload.blood_group_id,
                    payload.date_of_birth,
                    payload.phone.strip(),
                    payload.email.strip() if payload.email else None,
                    payload.city.strip(),
                    1 if payload.is_eligible else 0,
                ),
            )
            row = conn.execute(
                """
                SELECT d.*, bg.group_code
                FROM donors d
                JOIN blood_groups bg ON d.blood_group_id = bg.id
                WHERE d.id = ?
                """,
                (cur.lastrowid,),
            ).fetchone()
            return dict(row)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"Donor conflict: {exc}") from exc


@router.patch("/donors/{donor_id}")
def update_donor(donor_id: int, payload: DonorUpdate):
    updates = {}
    if payload.full_name is not None:
        updates["full_name"] = payload.full_name.strip()
    if payload.phone is not None:
        updates["phone"] = payload.phone.strip()
    if payload.email is not None:
        updates["email"] = payload.email.strip() or None
    if payload.city is not None:
        updates["city"] = payload.city.strip()
    if payload.is_eligible is not None:
        updates["is_eligible"] = 1 if payload.is_eligible else 0

    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    set_clause = ", ".join(f"{col} = ?" for col in updates)
    values = list(updates.values()) + [donor_id]

    try:
        with db_transaction() as conn:
            cur = conn.execute(f"UPDATE donors SET {set_clause} WHERE id = ?", values)
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Donor not found")
            row = conn.execute(
                """
                SELECT d.*, bg.group_code
                FROM donors d
                JOIN blood_groups bg ON d.blood_group_id = bg.id
                WHERE d.id = ?
                """,
                (donor_id,),
            ).fetchone()
            return dict(row)
    except sqlite3.IntegrityError as exc:
        raise HTTPException(status_code=409, detail=f"Donor update conflict: {exc}") from exc


@router.get("/donations")
def list_donations(donor_id: Optional[int] = Query(default=None, gt=0)):
    conn = get_connection()
    try:
        query = """
            SELECT dr.*, d.full_name AS donor_name, bg.group_code
            FROM donation_records dr
            JOIN donors d ON dr.donor_id = d.id
            JOIN blood_groups bg ON d.blood_group_id = bg.id
        """
        params: list = []
        if donor_id is not None:
            query += " WHERE dr.donor_id = ?"
            params.append(donor_id)
        query += " ORDER BY dr.donation_date DESC, dr.id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/donations", status_code=201)
def create_donation(payload: DonationCreate):
    return record_donation(payload)
