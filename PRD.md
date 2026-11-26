# Product Requirements Document (PRD): BloodLink
**Blood Bank Inventory & Donor Coordination Management System**

---

## 1. Overview & Problem Statement
Blood banks must maintain accurate, real-time visibility into available blood units, prevent wastage from expired stock, enforce donor safety rules, and fulfill hospital requests rapidly with compatible blood types.

**BloodLink** is a full-stack database and coordination system built with a **strictly separated backend and frontend** architecture:
- **Backend (`backend/`)**: Python + **FastAPI** + **SQLite** (3NF normalized schema, transactional integrity, REST API with OpenAPI/Swagger docs).
- **Frontend (`frontend/`)**: **React** (Vite) single-page application consuming the REST API.

---

## 2. Architecture & Repository Structure

```text
BloodLink/
├── PRD.md
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, router registration
│   │   ├── database.py          # SQLite connection, foreign_keys pragma, tx helper
│   │   ├── schema.sql           # DDL: tables, constraints, indexes, views
│   │   ├── seed.sql             # Blood groups, compatibility matrix, sample data
│   │   ├── models.py            # Pydantic request/response schemas
│   │   ├── routers/             # API route handlers (donors, inventory, requests, etc.)
│   │   └── services/            # Business logic (eligibility, expiry, FEFO matching)
│   ├── tests/                   # pytest suite for DB, services, and API endpoints
│   └── requirements.txt
└── frontend/
    ├── package.json
    ├── vite.config.js           # Dev proxy (/api -> http://localhost:8000)
    └── src/
        ├── api/                 # Typed/clean fetch client for backend endpoints
        ├── components/          # Reusable UI components (badges, tables, modals)
        └── pages/               # Dashboard, Donors, Inventory, Requests & Distribution
```

---

## 3. Target Users
1. **Blood Bank Coordinator / Admin**: Registers donors, logs donations, monitors inventory & expiry alerts, and dispatches matched blood units to hospitals.
2. **Hospital Representative (via Coordinator)**: Submits blood requests specifying blood group, component type, units needed, and urgency level.

---

## 4. Functional Requirements

### FR-1: Blood Groups & Compatibility Matrix
- Support all 8 standard ABO/Rh blood groups: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
- Store ABO/Rh compatibility rules in a dedicated `blood_compatibility` table with priority (`1` = exact match, `2` = compatible donor group).

### FR-2: Donor Management & Eligibility
- Register and update donors (`full_name`, `blood_group_id`, `date_of_birth`, `phone`, `email`, `city`, `is_eligible`).
- Search/filter donors by blood group, city, or eligibility status.
- **56-Day Cooldown Rule**: Enforce a minimum 56-day interval between whole-blood donations; block or flag ineligible donations.

### FR-3: Donation Records & Automatic Inventory Creation
- Record each donation (`donor_id`, `donation_date`, `volume_ml`, `hemoglobin_level`, `screening_status`, `notes`).
- When a donation passes screening (`passed`), automatically generate a tracked blood bag in `blood_inventory` with a unique `bag_code`, `collection_date`, and calculated `expiry_date` (e.g., +35 days for Whole Blood, +42 days for RBC, +365 days for Plasma, +5 days for Platelets) and update the donor's `last_donation_date`.

### FR-4: Blood Inventory & Expiry Tracking
- Track every unit individually (`bag_code`, `blood_group_id`, `component_type`, `collection_date`, `expiry_date`, `status`: `available`, `reserved`, `issued`, `expired`, `discarded`).
- Provide an **Expiry Sync** operation (run on read/startup and via endpoint) that automatically marks `available` bags with `expiry_date < CURRENT_DATE` as `expired`.
- Highlight bags **expiring within 7 days** on the dashboard.
- Provide aggregated stock counts by blood group and component type.

### FR-5: Hospital Request Management & FEFO Matching
- Manage partner hospitals (`name`, `license_no`, `phone`, `city`, `address`).
- Create hospital blood requests (`hospital_id`, `blood_group_id`, `component_type`, `units_requested`, `urgency`: `routine` | `urgent` | `critical`, `status`: `pending` | `partial` | `fulfilled` | `cancelled`).
- **FEFO (First-Expired, First-Out) Matching Engine**:
  - Preview or execute matching for any `pending`/`partial` request.
  - Select only `available`, non-expired bags matching `component_type` and compatible `blood_group_id`.
  - Order candidates by `compatibility_priority ASC, expiry_date ASC` (exact match first, earliest-expiring bag first).
  - Support partial fulfillment if fewer than `units_requested` are available, or strict atomic allocation.

### FR-6: Blood Distribution & Audit Trail
- Execute dispatch inside an **atomic SQLite transaction (`BEGIN IMMEDIATE`)** so concurrent requests cannot double-allocate the same bag.
- Mark allocated bags as `issued`, update `hospital_requests.units_fulfilled` & `status`, and insert immutable records into `blood_distribution` (`request_id`, `inventory_id`, `issued_at`, `issued_by`, `notes`).

---

## 5. Non-Functional Requirements
- **Data Integrity**: `PRAGMA foreign_keys = ON`, `CHECK` constraints on enums/volumes, and `UNIQUE` constraints on `bag_code`, `email`, and `license_no`.
- **Separation of Concerns**: Backend exposes a versioned JSON REST API (`/api/v1/...`); frontend communicates exclusively via HTTP/JSON.
- **API Documentation**: Auto-generated OpenAPI/Swagger UI available at `/docs`.
- **Testability**: Automated `pytest` suite covering donor cooldown, auto-expiry, ABO/Rh compatibility, FEFO ordering, and atomic request fulfillment.

---

## 6. Database Schema (3NF)

```mermaid
erDiagram
    blood_groups ||--o{ donors : "has"
    blood_groups ||--o{ blood_inventory : "typed as"
    blood_groups ||--o{ hospital_requests : "requests"
    blood_groups ||--o{ blood_compatibility : "recipient"
    blood_groups ||--o{ blood_compatibility : "donor"
    donors ||--o{ donation_records : "makes"
    donation_records ||--o{ blood_inventory : "produces"
    hospitals ||--o{ hospital_requests : "submits"
    hospital_requests ||--o{ blood_distribution : "fulfilled by"
    blood_inventory ||--o| blood_distribution : "dispatched in"
```

### Key Tables
| Table | Purpose | Key Constraints |
|---|---|---|
| `blood_groups` | 8 ABO/Rh types | `group_code` UNIQUE |
| `blood_compatibility` | Recipient ↔ Donor compatibility + priority | PK `(recipient_group_id, donor_group_id)` |
| `donors` | Donor profiles & eligibility | FK `blood_group_id`, `email` UNIQUE |
| `donation_records` | Historical donation log | FK `donor_id`, `volume_ml > 0` |
| `blood_inventory` | Tracked blood bags + expiry | FK `donation_id`, `blood_group_id`, `bag_code` UNIQUE |
| `hospitals` | Partner hospitals | `license_no` UNIQUE |
| `hospital_requests` | Blood requests & fulfillment progress | FK `hospital_id`, `blood_group_id`, `units_requested > 0` |
| `blood_distribution` | Immutable dispatch audit log | FK `request_id`, `inventory_id` UNIQUE |

---

## 7. Core REST API Endpoints (`/api/v1`)
- `GET /health` — Health check + DB status
- `GET /dashboard/summary` — Stock by blood group, expiring-soon count, pending/critical requests
- `GET /blood-groups` & `GET /blood-groups/{id}/compatible` — Lookup & compatibility
- `GET /donors`, `POST /donors`, `PATCH /donors/{id}` — Donor CRUD & search
- `GET /donations`, `POST /donations` — Log donation (enforces 56-day rule, auto-creates bag)
- `GET /inventory`, `POST /inventory/sync-expiry`, `PATCH /inventory/{id}/status` — Inventory & expiry management
- `GET /hospitals`, `POST /hospitals` — Hospital directory
- `GET /requests`, `POST /requests`, `GET /requests/{id}/match-preview`, `POST /requests/{id}/fulfill`, `PATCH /requests/{id}/cancel` — Request & FEFO matching
- `GET /distributions` — Distribution history log

---

## 8. Frontend Pages (React + Vite)
1. **Dashboard**: KPI cards (Total Available Units, Expiring in 7 Days, Pending Requests, Total Donors), Blood Group Stock Grid, and Urgent Alerts.
2. **Donors & Donations**: Donor directory with search/filter, "Register Donor" modal, and "Log Donation" modal (with eligibility feedback).
3. **Blood Inventory**: Filterable bag table (by blood group, component, status, expiring-soon), manual "Sync Expiry" button, and discard action.
4. **Requests & Distribution**: Create hospital request, "Preview FEFO Match" & "Fulfill / Dispatch" actions, plus a Distribution Audit Log tab.

---

## 9. Verification Plan
1. Run `pytest` in `backend/` to verify schema constraints, 56-day cooldown, expiry sync, FEFO matching order, and concurrent/insufficient stock handling.
2. Build `frontend/` (`npm run build`) to ensure zero TypeScript/JSX/Vite bundling errors.
3. Run both servers locally (`uvicorn` on `:8000`, `vite` on `:5173`) and verify end-to-end flows in the UI.
