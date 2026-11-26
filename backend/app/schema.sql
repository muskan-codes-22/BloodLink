PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS blood_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_code TEXT NOT NULL UNIQUE CHECK (
        group_code IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
    )
);

CREATE TABLE IF NOT EXISTS blood_compatibility (
    recipient_group_id INTEGER NOT NULL,
    donor_group_id INTEGER NOT NULL,
    priority INTEGER NOT NULL CHECK (priority IN (1, 2)),
    PRIMARY KEY (recipient_group_id, donor_group_id),
    FOREIGN KEY (recipient_group_id) REFERENCES blood_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (donor_group_id) REFERENCES blood_groups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS donors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    blood_group_id INTEGER NOT NULL,
    date_of_birth TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT UNIQUE,
    city TEXT NOT NULL,
    last_donation_date TEXT,
    is_eligible INTEGER NOT NULL DEFAULT 1 CHECK (is_eligible IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (blood_group_id) REFERENCES blood_groups(id)
);

CREATE TABLE IF NOT EXISTS donation_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    donor_id INTEGER NOT NULL,
    donation_date TEXT NOT NULL,
    volume_ml INTEGER NOT NULL CHECK (volume_ml > 0 AND volume_ml <= 600),
    hemoglobin_level REAL NOT NULL CHECK (hemoglobin_level >= 5.0 AND hemoglobin_level <= 22.0),
    component_type TEXT NOT NULL DEFAULT 'Whole Blood' CHECK (
        component_type IN ('Whole Blood', 'RBC', 'Plasma', 'Platelets')
    ),
    screening_status TEXT NOT NULL DEFAULT 'passed' CHECK (
        screening_status IN ('passed', 'deferred', 'failed')
    ),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS blood_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    donation_id INTEGER,
    blood_group_id INTEGER NOT NULL,
    bag_code TEXT NOT NULL UNIQUE,
    component_type TEXT NOT NULL CHECK (
        component_type IN ('Whole Blood', 'RBC', 'Plasma', 'Platelets')
    ),
    collection_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (
        status IN ('available', 'reserved', 'issued', 'expired', 'discarded')
    ),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (donation_id) REFERENCES donation_records(id) ON DELETE SET NULL,
    FOREIGN KEY (blood_group_id) REFERENCES blood_groups(id),
    CHECK (expiry_date >= collection_date)
);

CREATE TABLE IF NOT EXISTS hospitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    license_no TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hospital_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER NOT NULL,
    blood_group_id INTEGER NOT NULL,
    component_type TEXT NOT NULL CHECK (
        component_type IN ('Whole Blood', 'RBC', 'Plasma', 'Platelets')
    ),
    units_requested INTEGER NOT NULL CHECK (units_requested > 0),
    units_fulfilled INTEGER NOT NULL DEFAULT 0 CHECK (units_fulfilled >= 0),
    urgency TEXT NOT NULL DEFAULT 'routine' CHECK (
        urgency IN ('routine', 'urgent', 'critical')
    ),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'partial', 'fulfilled', 'cancelled')
    ),
    notes TEXT,
    requested_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE,
    FOREIGN KEY (blood_group_id) REFERENCES blood_groups(id)
);

CREATE TABLE IF NOT EXISTS blood_distribution (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    inventory_id INTEGER NOT NULL UNIQUE,
    issued_at TEXT NOT NULL DEFAULT (datetime('now')),
    issued_by TEXT NOT NULL DEFAULT 'Blood Bank Coordinator',
    notes TEXT,
    FOREIGN KEY (request_id) REFERENCES hospital_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES blood_inventory(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_inventory_matching
    ON blood_inventory(blood_group_id, component_type, status, expiry_date);

CREATE INDEX IF NOT EXISTS idx_donors_blood_group
    ON donors(blood_group_id);

CREATE INDEX IF NOT EXISTS idx_requests_status_urgency
    ON hospital_requests(status, urgency);

CREATE VIEW IF NOT EXISTS v_inventory_summary AS
SELECT
    bg.id AS blood_group_id,
    bg.group_code,
    COUNT(CASE WHEN bi.status = 'available' AND bi.expiry_date >= date('now') THEN 1 END) AS available_units,
    COUNT(CASE WHEN bi.status = 'available' AND bi.expiry_date >= date('now') AND bi.expiry_date <= date('now', '+7 days') THEN 1 END) AS expiring_soon_units,
    COUNT(CASE WHEN bi.status = 'issued' THEN 1 END) AS issued_units,
    COUNT(CASE WHEN bi.status = 'expired' OR (bi.status = 'available' AND bi.expiry_date < date('now')) THEN 1 END) AS expired_units
FROM blood_groups bg
LEFT JOIN blood_inventory bi ON bg.id = bi.blood_group_id
GROUP BY bg.id, bg.group_code
ORDER BY bg.id;
