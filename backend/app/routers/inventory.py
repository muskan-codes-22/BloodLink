from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from app.database import db_transaction, get_connection
from app.models import InventoryStatusUpdate
from app.services.inventory_service import sync_expired_inventory

router = APIRouter(tags=["Inventory & Dashboard"])


@router.get("/blood-groups")
def list_blood_groups():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT id, group_code FROM blood_groups ORDER BY id").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.get("/blood-groups/{group_id}/compatible")
def get_compatible_donors(group_id: int):
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT bg.id, bg.group_code, bc.priority
            FROM blood_compatibility bc
            JOIN blood_groups bg ON bc.donor_group_id = bg.id
            WHERE bc.recipient_group_id = ?
            ORDER BY bc.priority ASC, bg.id ASC
            """,
            (group_id,),
        ).fetchall()
        if not rows:
            raise HTTPException(status_code=404, detail="Blood group not found")
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.get("/dashboard/summary")
def get_dashboard_summary():
    with db_transaction() as conn:
        sync_expired_inventory(conn)
        stock_by_group = [
            dict(r) for r in conn.execute("SELECT * FROM v_inventory_summary").fetchall()
        ]
        totals = dict(
            conn.execute(
                """
                SELECT
                    (SELECT COUNT(*) FROM blood_inventory WHERE status = 'available') AS total_available_units,
                    (SELECT COUNT(*) FROM blood_inventory WHERE status = 'available' AND expiry_date <= date('now', '+7 days')) AS expiring_soon_units,
                    (SELECT COUNT(*) FROM blood_inventory WHERE status = 'expired') AS expired_units,
                    (SELECT COUNT(*) FROM hospital_requests WHERE status IN ('pending', 'partial')) AS open_requests,
                    (SELECT COUNT(*) FROM hospital_requests WHERE status IN ('pending', 'partial') AND urgency = 'critical') AS critical_requests,
                    (SELECT COUNT(*) FROM donors) AS total_donors
                """
            ).fetchone()
        )
        expiring_bags = [
            dict(r)
            for r in conn.execute(
                """
                SELECT bi.*, bg.group_code,
                       CAST(julianday(bi.expiry_date) - julianday(date('now')) AS INTEGER) AS days_until_expiry
                FROM blood_inventory bi
                JOIN blood_groups bg ON bi.blood_group_id = bg.id
                WHERE bi.status = 'available' AND bi.expiry_date <= date('now', '+7 days')
                ORDER BY bi.expiry_date ASC
                """
            ).fetchall()
        ]
        return {
            "totals": totals,
            "stock_by_group": stock_by_group,
            "expiring_bags": expiring_bags,
        }


@router.get("/inventory")
def list_inventory(
    blood_group_id: Optional[int] = Query(default=None, ge=1, le=8),
    component_type: Optional[str] = None,
    status: Optional[str] = None,
    expiring_within_days: Optional[int] = Query(default=None, ge=0, le=365),
):
    with db_transaction() as conn:
        sync_expired_inventory(conn)
        query = """
            SELECT
                bi.*,
                bg.group_code,
                CAST(julianday(bi.expiry_date) - julianday(date('now')) AS INTEGER) AS days_until_expiry
            FROM blood_inventory bi
            JOIN blood_groups bg ON bi.blood_group_id = bg.id
            WHERE 1=1
        """
        params: list = []

        if blood_group_id is not None:
            query += " AND bi.blood_group_id = ?"
            params.append(blood_group_id)

        if component_type:
            query += " AND bi.component_type = ?"
            params.append(component_type)

        if status:
            query += " AND bi.status = ?"
            params.append(status)

        if expiring_within_days is not None:
            query += " AND bi.status = 'available' AND bi.expiry_date <= date('now', ?)"
            params.append(f"+{expiring_within_days} days")

        query += " ORDER BY bi.expiry_date ASC, bi.id DESC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


@router.post("/inventory/sync-expiry")
def trigger_expiry_sync():
    with db_transaction() as conn:
        expired_count = sync_expired_inventory(conn)
        return {"expired_marked": expired_count}


@router.patch("/inventory/{inventory_id}/status")
def update_inventory_status(inventory_id: int, payload: InventoryStatusUpdate):
    with db_transaction() as conn:
        existing = conn.execute(
            "SELECT * FROM blood_inventory WHERE id = ?",
            (inventory_id,),
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Inventory bag not found")
        if existing["status"] == "issued":
            raise HTTPException(status_code=400, detail="Issued bags cannot change status")

        conn.execute(
            "UPDATE blood_inventory SET status = ? WHERE id = ?",
            (payload.status, inventory_id),
        )
        updated = conn.execute(
            """
            SELECT bi.*, bg.group_code
            FROM blood_inventory bi
            JOIN blood_groups bg ON bi.blood_group_id = bg.id
            WHERE bi.id = ?
            """,
            (inventory_id,),
        ).fetchone()
        return dict(updated)
