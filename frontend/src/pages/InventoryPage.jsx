import { useEffect, useState } from "react";
import { api } from "../api/client";

const COMPONENTS = ["Whole Blood", "RBC", "Plasma", "Platelets"];
const STATUSES = ["", "available", "issued", "expired", "discarded"];

export default function InventoryPage({ bloodGroups }) {
  const [bags, setBags] = useState([]);
  const [filters, setFilters] = useState({ blood_group_id: "", component_type: "", status: "" });
  const [message, setMessage] = useState("");

  const loadInventory = async () => {
    try {
      const data = await api.getInventory(filters);
      setBags(data);
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [filters]);

  const handleSyncExpiry = async () => {
    const res = await api.syncExpiry();
    setMessage(`Expiry sync complete: ${res.expired_marked} bag(s) marked as expired.`);
    loadInventory();
  };

  const handleDiscard = async (id) => {
    await api.updateInventoryStatus(id, "discarded");
    loadInventory();
  };

  return (
    <div>
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card">
        <div className="card-header">
          <div className="filters-row">
            {STATUSES.map((st) => (
              <button
                key={st || "all"}
                className={`chip ${filters.status === st ? "active" : ""}`}
                onClick={() => setFilters({ ...filters, status: st })}
              >
                {st ? st.charAt(0).toUpperCase() + st.slice(1) : "All Units"}
              </button>
            ))}
          </div>
          <div className="filters-row">
            <select
              value={filters.blood_group_id}
              onChange={(e) => setFilters({ ...filters, blood_group_id: e.target.value })}
            >
              <option value="">All Blood Groups</option>
              {bloodGroups.map((bg) => (
                <option key={bg.id} value={bg.id}>{bg.group_code}</option>
              ))}
            </select>
            <select
              value={filters.component_type}
              onChange={(e) => setFilters({ ...filters, component_type: e.target.value })}
            >
              <option value="">All Components</option>
              {COMPONENTS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button className="btn btn-primary" onClick={handleSyncExpiry}>
              Sync Expiry
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bag Code</th>
                <th>Blood Group</th>
                <th>Component</th>
                <th>Collected</th>
                <th>Expiry Date</th>
                <th>Shelf Life</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bags.map((bag) => (
                <tr key={bag.id}>
                  <td><strong>{bag.bag_code}</strong></td>
                  <td><span className="blood-pill">{bag.group_code}</span></td>
                  <td>{bag.component_type}</td>
                  <td>{bag.collection_date}</td>
                  <td>{bag.expiry_date}</td>
                  <td>
                    {bag.status === "available" ? (
                      <span
                        className={`badge ${
                          bag.days_until_expiry <= 7 ? "badge-urgent" : "badge-available"
                        }`}
                      >
                        {bag.days_until_expiry}d left
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <span className={`badge badge-${bag.status}`}>{bag.status}</span>
                  </td>
                  <td>
                    {bag.status === "available" || bag.status === "expired" ? (
                      <button className="btn btn-sm" onClick={() => handleDiscard(bag.id)}>
                        Discard
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
