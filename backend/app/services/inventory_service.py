from datetime import date, timedelta
import sqlite3

COMPONENT_SHELF_LIFE_DAYS = {
    "Whole Blood": 35,
    "RBC": 42,
    "Plasma": 365,
    "Platelets": 5,
}


def sync_expired_inventory(conn: sqlite3.Connection) -> int:
    """Mark all available bags whose expiry_date is before today as expired."""
    cursor = conn.execute(
        """
        UPDATE blood_inventory
        SET status = 'expired'
        WHERE status = 'available' AND expiry_date < date('now')
        """
    )
    return cursor.rowcount


def compute_expiry_date(collection_date_str: str, component_type: str) -> str:
    """Calculate expiry date from collection date and component shelf life."""
    collection_dt = date.fromisoformat(collection_date_str)
    shelf_days = COMPONENT_SHELF_LIFE_DAYS[component_type]
    return (collection_dt + timedelta(days=shelf_days)).isoformat()


def generate_bag_code(conn: sqlite3.Connection, collection_date_str: str) -> str:
    """Generate a unique sequential bag code for the given year."""
    year = collection_date_str[:4]
    row = conn.execute(
        "SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM blood_inventory"
    ).fetchone()
    next_id = row["next_id"]
    return f"BAG-{year}-{next_id:04d}"
