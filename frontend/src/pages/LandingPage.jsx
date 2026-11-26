import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function LandingPage({ onEnterApp }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then((res) => setStats(res.totals))
      .catch(() => setStats(null));
  }, []);

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand-inline">
            <div className="brand-mark">+</div>
            <div>
              <strong style={{ fontSize: "1.15rem", letterSpacing: "-0.02em" }}>BloodLink</strong>
              <span style={{ display: "block", fontSize: "0.74rem", color: "var(--muted)" }}>
                Blood Bank & Donor OS
              </span>
            </div>
          </div>

          <div className="filters-row">
            <a href="#features" className="landing-link">Capabilities</a>
            <a href="#workflow" className="landing-link">How It Works</a>
            <button className="btn btn-primary" onClick={() => onEnterApp("dashboard")}>
              Launch Dashboard →
            </button>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-grid">
          <div>
            <span className="hero-pill">FastAPI • SQLite 3NF • React</span>
            <h1 className="hero-title">
              Precision Blood Bank Inventory &{" "}
              <span style={{ color: "#fb7185" }}>Donor Coordination</span>
            </h1>
            <p className="hero-subtitle">
              Track blood availability and expiry dates in real time, enforce 56-day donor
              eligibility rules, and fulfill hospital requests with atomic FEFO
              (First-Expired, First-Out) compatibility matching.
            </p>
            <div className="filters-row" style={{ marginTop: "1.75rem" }}>
              <button
                className="btn btn-primary"
                style={{ padding: "0.78rem 1.4rem", fontSize: "0.95rem" }}
                onClick={() => onEnterApp("dashboard")}
              >
                Launch Command Center →
              </button>
              <button
                className="btn hero-secondary-btn"
                onClick={() => onEnterApp("requests")}
              >
                Match Hospital Requests
              </button>
            </div>
          </div>

          <div className="hero-preview-card">
            <div className="hero-preview-header">
              <span>Live System Snapshot</span>
              <span className="badge badge-available">
                {stats ? "API Connected" : "Ready"}
              </span>
            </div>
            <div className="hero-stats-grid">
              <div className="hero-stat-box">
                <div className="hero-stat-num">{stats ? stats.total_available_units : "—"}</div>
                <div className="hero-stat-lbl">Available Units</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-num" style={{ color: "#fbbf24" }}>
                  {stats ? stats.expiring_soon_units : "—"}
                </div>
                <div className="hero-stat-lbl">Expiring ≤ 7 Days</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-num" style={{ color: "#fb7185" }}>
                  {stats ? stats.open_requests : "—"}
                </div>
                <div className="hero-stat-lbl">Open Requests</div>
              </div>
              <div className="hero-stat-box">
                <div className="hero-stat-num" style={{ color: "#818cf8" }}>
                  {stats ? stats.total_donors : "—"}
                </div>
                <div className="hero-stat-lbl">Registered Donors</div>
              </div>
            </div>
            <div className="hero-preview-footer">
              <span>8 ABO/Rh Groups • Atomic SQLite Transactions</span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="landing-section">
        <div className="landing-section-header">
          <h2>Built With Clinical & Database Standards</h2>
          <p>Engineered to eliminate wastage, prevent double-allocation, and protect donors.</p>
        </div>
        <div className="grid-4">
          <div className="card">
            <div className="kpi-icon red" style={{ marginBottom: "0.85rem" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </div>
            <h3 className="card-title" style={{ marginBottom: "0.4rem" }}>FEFO Compatibility Engine</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
              Matches exact ABO/Rh blood types first, then compatible donor groups ordered by
              earliest expiry date.
            </p>
          </div>

          <div className="card">
            <div className="kpi-icon indigo" style={{ marginBottom: "0.85rem" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
            </div>
            <h3 className="card-title" style={{ marginBottom: "0.4rem" }}>56-Day Donor Cooldown</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
              Enforces minimum donation intervals and hemoglobin screening before generating
              new inventory bags.
            </p>
          </div>

          <div className="card">
            <div className="kpi-icon amber" style={{ marginBottom: "0.85rem" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
              </svg>
            </div>
            <h3 className="card-title" style={{ marginBottom: "0.4rem" }}>Automated Expiry Sync</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
              Tracks component shelf life (Whole Blood, RBC, Plasma, Platelets) and surfaces
              7-day expiry alerts.
            </p>
          </div>

          <div className="card">
            <div className="kpi-icon green" style={{ marginBottom: "0.85rem" }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
              </svg>
            </div>
            <h3 className="card-title" style={{ marginBottom: "0.4rem" }}>Atomic Dispatch Audit</h3>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
              Executes bag allocation inside SQLite BEGIN IMMEDIATE transactions with an
              immutable distribution log.
            </p>
          </div>
        </div>
      </section>

      <section id="workflow" className="landing-section" style={{ paddingTop: 0 }}>
        <div className="card" style={{ padding: "1.75rem" }}>
          <div className="card-header">
            <h2 className="card-title" style={{ fontSize: "1.15rem" }}>End-to-End Coordination Workflow</h2>
            <button className="btn btn-primary btn-sm" onClick={() => onEnterApp("dashboard")}>
              Try It Now →
            </button>
          </div>
          <div className="grid-4" style={{ marginBottom: 0 }}>
            <div>
              <span className="blood-pill">01</span>
              <h4 style={{ margin: "0.6rem 0 0.25rem" }}>Register & Screen</h4>
              <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--muted)" }}>
                Add donors and log screened donations to auto-generate tracked blood bags.
              </p>
            </div>
            <div>
              <span className="blood-pill">02</span>
              <h4 style={{ margin: "0.6rem 0 0.25rem" }}>Monitor Shelf Life</h4>
              <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--muted)" }}>
                Inspect stock by ABO/Rh group and act on bags expiring within 7 days.
              </p>
            </div>
            <div>
              <span className="blood-pill">03</span>
              <h4 style={{ margin: "0.6rem 0 0.25rem" }}>Preview FEFO Match</h4>
              <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--muted)" }}>
                Select compatible units automatically ordered by exact match and earliest expiry.
              </p>
            </div>
            <div>
              <span className="blood-pill">04</span>
              <h4 style={{ margin: "0.6rem 0 0.25rem" }}>Dispatch & Audit</h4>
              <p style={{ margin: 0, fontSize: "0.83rem", color: "var(--muted)" }}>
                Issue units atomically to partner hospitals with a permanent audit trail.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
