from pathlib import Path
import sqlite3
from fastapi import HTTPException

from app.database import db_transaction, get_connection
from app.models import FulfillRequestPayload
from app.services.inventory_service import sync_expired_inventory


def find_compatible_bags(
    conn: sqlite3.Connection,
    recipient_group_id: int,
    component_type: str,
    limit: int,
) -> list[dict]:
    """Find non-expired available bags ordered by exact match first, then earliest expiry (FEFO)."""
    sync_expired_inventory(conn)
    rows = conn.execute(
        """
        SELECT
            bi.id,
            bi.bag_code,
            bi.blood_group_id,
            bg.group_code,
            bi.component_type,
            bi.collection_date,
            bi.expiry_date,
            bi.status,
            bc.priority AS compatibility_priority
        FROM blood_inventory bi
        JOIN blood_compatibility bc ON bi.blood_group_id = bc.donor_group_id
        JOIN blood_groups bg ON bi.blood_group_id = bg.id
        WHERE bc.recipient_group_id = ?
          AND bi.component_type = ?
          AND bi.status = 'available'
          AND bi.expiry_date >= date('now')
        ORDER BY bc.priority ASC, bi.expiry_date ASC, bi.id ASC
        LIMIT ?
        """,
        (recipient_group_id, component_type, limit),
    ).fetchall()
    return [dict(r) for r in rows]


def preview_request_match(request_id: int, db_path: Path | None = None) -> dict:
    """Preview FEFO-matched compatible bags for a hospital request without mutating state."""
    conn = get_connection(db_path)
    try:
        req = conn.execute(
            """
            SELECT hr.*, h.name AS hospital_name, bg.group_code
            FROM hospital_requests hr
            JOIN hospitals h ON hr.hospital_id = h.id
            JOIN blood_groups bg ON hr.blood_group_id = bg.id
            WHERE hr.id = ?
            """,
            (request_id,),
        ).fetchone()
        if not req:
            raise HTTPException(status_code=404, detail="Hospital request not found")

        remaining = max(0, req["units_requested"] - req["units_fulfilled"])
        candidates = (
            find_compatible_bags(conn, req["blood_group_id"], req["component_type"], remaining)
            if req["status"] in ("pending", "partial") and remaining > 0
            else []
        )
        return {
            "request": dict(req),
            "units_remaining": remaining,
            "matched_units_available": len(candidates),
            "candidate_bags": candidates,
        }
    finally:
        conn.close()


def fulfill_hospital_request(
    request_id: int,
    payload: FulfillRequestPayload,
    db_path: Path | None = None,
) -> dict:
    """Atomically allocate and issue FEFO-matched blood bags for a hospital request."""
    with db_transaction(db_path) as conn:
        req = conn.execute(
            "SELECT * FROM hospital_requests WHERE id = ?",
            (request_id,),
        ).fetchone()

        if not req:
            raise HTTPException(status_code=404, detail="Hospital request not found")

        if req["status"] in ("fulfilled", "cancelled"):
            raise HTTPException(
                status_code=400,
                detail=f"Cannot fulfill a request that is already '{req['status']}'",
            )

        remaining = req["units_requested"] - req["units_fulfilled"]
        if remaining <= 0:
            raise HTTPException(status_code=400, detail="Request already has 0 remaining units")

        candidates = find_compatible_bags(
            conn,
            req["blood_group_id"],
            req["component_type"],
            remaining,
        )

        if not candidates:
            raise HTTPException(
                status_code=409,
                detail="No compatible non-expired blood units currently available in inventory",
            )

        if not payload.allow_partial and len(candidates) < remaining:
            raise HTTPException(
                status_code=409,
                detail=f"Insufficient stock: needed {remaining} units, only {len(candidates)} available",
            )

        issued_bags = []
        for bag in candidates:
            conn.execute(
                "UPDATE blood_inventory SET status = 'issued' WHERE id = ?",
                (bag["id"],),
            )
            conn.execute(
                """
                INSERT INTO blood_distribution (request_id, inventory_id, issued_by, notes)
                VALUES (?, ?, ?, ?)
                """,
                (request_id, bag["id"], payload.issued_by, payload.notes),
            )
            issued_bags.append(bag)

        new_fulfilled = req["units_fulfilled"] + len(issued_bags)
        new_status = "fulfilled" if new_fulfilled >= req["units_requested"] else "partial"

        conn.execute(
            """
            UPDATE hospital_requests
            SET units_fulfilled = ?, status = ?
            WHERE id = ?
            """,
            (new_fulfilled, new_status, request_id),
        )

        updated_req = dict(
            conn.execute(
                """
                SELECT hr.*, h.name AS hospital_name, bg.group_code
                FROM hospital_requests hr
                JOIN hospitals h ON hr.hospital_id = h.id
                JOIN blood_groups bg ON hr.blood_group_id = bg.id
                WHERE hr.id = ?
                """,
                (request_id,),
            ).fetchone()
        )

        return {
            "request": updated_req,
            "issued_count": len(issued_bags),
            "issued_bags": issued_bags,
        }
