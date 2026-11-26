import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = APP_DIR.parent / "bloodlink.db"


def get_db_path() -> Path:
    env_path = os.getenv("BLOODLINK_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    target = db_path or get_db_path()
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_transaction(db_path: Path | None = None):
    """Context manager for atomic write transactions using BEGIN IMMEDIATE."""
    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE;")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | None = None, seed: bool = True) -> None:
    """Initialize database schema and optionally load seed data if empty."""
    conn = get_connection(db_path)
    try:
        schema_sql = (APP_DIR / "schema.sql").read_text(encoding="utf-8")
        conn.executescript(schema_sql)
        conn.execute("PRAGMA foreign_keys = ON;")

        if seed:
            count = conn.execute("SELECT COUNT(*) FROM blood_groups").fetchone()[0]
            if count == 0:
                seed_sql = (APP_DIR / "seed.sql").read_text(encoding="utf-8")
                conn.executescript(seed_sql)
        conn.commit()
    finally:
        conn.close()
