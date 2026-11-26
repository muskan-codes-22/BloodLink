from datetime import date
from pathlib import Path
from fastapi import HTTPException

from app.database import db_transaction
from app.models import DonationCreate
from app.services.inventory_service import compute_expiry_date, generate_bag_code

DONATION_COOLDOWN_DAYS = 56


def record_donation(payload: DonationCreate, db_path: Path | None = None) -> dict:
    """Validate donor eligibility, log donation, and auto-create an inventory bag if passed."""
    with db_transaction(db_path) as conn:
        donor = conn.execute(
            """
            SELECT d.*, bg.group_code
            FROM donors d
            JOIN blood_groups bg ON d.blood_group_id = bg.id
            WHERE d.id = ?
            """,
            (payload.donor_id,),
        ).fetchone()

        if not donor:
            raise HTTPException(status_code=404, detail="Donor not found")

        if not donor["is_eligible"]:
            raise HTTPException(
                status_code=400,
                detail=f"Donor '{donor['full_name']}' is currently marked as ineligible",
            )

        if donor["last_donation_date"]:
            last_dt = date.fromisoformat(donor["last_donation_date"])
            new_dt = date.fromisoformat(payload.donation_date)
            days_since = (new_dt - last_dt).days
            if days_since < 0:
                raise HTTPException(
                    status_code=400,
                    detail="Donation date cannot be earlier than the donor's last donation date",
                )
            if days_since < DONATION_COOLDOWN_DAYS:
                remaining = DONATION_COOLDOWN_DAYS - days_since
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Donor cooldown active: only {days_since} days since last donation. "
                        f"Wait {remaining} more day(s) (56-day minimum)."
                    ),
                )

        if payload.screening_status == "passed" and payload.hemoglobin_level < 12.5:
            raise HTTPException(
                status_code=400,
                detail="Hemoglobin level below 12.5 g/dL cannot pass screening",
            )

        cur = conn.execute(
            """
            INSERT INTO donation_records (
                donor_id, donation_date, volume_ml, hemoglobin_level,
                component_type, screening_status, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.donor_id,
                payload.donation_date,
                payload.volume_ml,
                payload.hemoglobin_level,
                payload.component_type,
                payload.screening_status,
                payload.notes,
            ),
        )
        donation_id = cur.lastrowid

        created_bag = None
        if payload.screening_status == "passed":
            conn.execute(
                "UPDATE donors SET last_donation_date = ? WHERE id = ?",
                (payload.donation_date, payload.donor_id),
            )
            bag_code = generate_bag_code(conn, payload.donation_date)
            expiry_date = compute_expiry_date(payload.donation_date, payload.component_type)
            bag_cur = conn.execute(
                """
                INSERT INTO blood_inventory (
                    donation_id, blood_group_id, bag_code, component_type,
                    collection_date, expiry_date, status
                ) VALUES (?, ?, ?, ?, ?, ?, 'available')
                """,
                (
                    donation_id,
                    donor["blood_group_id"],
                    bag_code,
                    payload.component_type,
                    payload.donation_date,
                    expiry_date,
                ),
            )
            created_bag = dict(
                conn.execute(
                    """
                    SELECT bi.*, bg.group_code
                    FROM blood_inventory bi
                    JOIN blood_groups bg ON bi.blood_group_id = bg.id
                    WHERE bi.id = ?
                    """,
                    (bag_cur.lastrowid,),
                ).fetchone()
            )

        donation_row = dict(
            conn.execute(
                """
                SELECT dr.*, d.full_name AS donor_name, bg.group_code
                FROM donation_records dr
                JOIN donors d ON dr.donor_id = d.id
                JOIN blood_groups bg ON d.blood_group_id = bg.id
                WHERE dr.id = ?
                """,
                (donation_id,),
            ).fetchone()
        )

        return {"donation": donation_row, "created_bag": created_bag}
