import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function DashboardPage({ onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [openRequests, setOpenRequests] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getDashboardSummary(), api.getRequests()])
      .then(([sum, reqs]) => {
        setSummary(sum);
        setOpenRequests(reqs.filter((r) => r.status === "pending" || r.status === "partial"));
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!summary) return <div className="card">Loading BloodLink command center...</div>;

  const { totals, stock_by_group, expiring_bags } = summary;

  return (
    <div>
      <div className="grid-4">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Available Blood Units</div>
            <div className="kpi-value" style={{ color: "var(--success)" }}>
              {totals.total_available_units}
            </div>
            <div className="kpi-sub">Ready for cross-match</div>
          </div>
          <div className="kpi-icon green">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Expiring Within 7 Days</div>
            <div className="kpi-value" style={{ color: "var(--warning)" }}>
              {totals.expiring_soon_units}
            </div>
            <div className="kpi-sub">Prioritize via FEFO</div>
          </div>
          <div className="kpi-icon amber">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
            </svg>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Open Hospital Requests</div>
            <div className="kpi-value" style={{ color: "var(--primary)" }}>
              {totals.open_requests}
            </div>
            <div className="kpi-sub">{totals.critical_requests} critical priority</div>
          </div>
          <div className="kpi-icon red">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
            </svg>
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Registered Donors</div>
            <div className="kpi-value" style={{ color: "var(--indigo)" }}>
              {totals.total_donors}
            </div>
            <div className="kpi-sub">Active donor network</div>
          </div>
          <div className="kpi-icon indigo">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Blood Group Stock Matrix</h3>
          <button className="btn btn-sm" onClick={() => onNavigate("inventory")}>
            Inspect All Bags →
          </button>
        </div>
        <div className="grid-groups">
          {stock_by_group.map((g) => {
            const pct = Math.min(100, (g.available_units / 4) * 100);
            const barClass = g.available_units === 0 ? "empty" : g.available_units === 1 ? "low" : "";
            return (
              <div className="group-tile" key={g.blood_group_id}>
                <div className="group-tile-top">
                  <span className="group-code">{g.group_code}</span>
                  <span className="group-count">{g.available_units}</span>
                </div>
                <div className="progress-track">
                  <div className={`progress-fill ${barClass}`} style={{ width: `${Math.max(pct, 8)}%` }} />
                </div>
                <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>
                  {g.expiring_soon_units > 0
                    ? `${g.expiring_soon_units} expiring soon`
                    : g.available_units === 0
                    ? "Out of stock"
                    : "Healthy stock"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Expiry Watchlist (≤ 7 Days)</h3>
            <button className="btn btn-sm" onClick={() => onNavigate("inventory")}>
              Manage Inventory
            </button>
          </div>
          {expiring_bags.length === 0 ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>
              All available units have more than 7 days of shelf life remaining.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bag Code</th>
                    <th>Group</th>
                    <th>Component</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {expiring_bags.map((bag) => (
                    <tr key={bag.id}>
                      <td><strong>{bag.bag_code}</strong></td>
                      <td><span className="blood-pill">{bag.group_code}</span></td>
                      <td>{bag.component_type}</td>
                      <td>
                        <span className="badge badge-urgent">
                          {bag.days_until_expiry}d left ({bag.expiry_date})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Open Hospital Requests</h3>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate("requests")}>
              Match & Dispatch →
            </button>
          </div>
          {openRequests.length === 0 ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>No pending hospital requests.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Hospital</th>
                    <th>Needed</th>
                    <th>Units</th>
                    <th>Urgency</th>
                  </tr>
                </thead>
                <tbody>
                  {openRequests.map((req) => (
                    <tr key={req.id}>
                      <td><strong>{req.hospital_name}</strong></td>
                      <td>
                        <span className="blood-pill">{req.group_code}</span>{" "}
                        <span style={{ color: "var(--muted)", fontSize: "0.8rem" }}>
                          {req.component_type}
                        </span>
                      </td>
                      <td>{req.units_fulfilled}/{req.units_requested}</td>
                      <td><span className={`badge badge-${req.urgency}`}>{req.urgency}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
