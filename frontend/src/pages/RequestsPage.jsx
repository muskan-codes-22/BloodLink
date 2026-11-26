import { useEffect, useState } from "react";
import { api } from "../api/client";

const COMPONENTS = ["Whole Blood", "RBC", "Plasma", "Platelets"];

export default function RequestsPage({ bloodGroups }) {
  const [hospitals, setHospitals] = useState([]);
  const [requests, setRequests] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [reqForm, setReqForm] = useState({
    hospital_id: "",
    blood_group_id: 1,
    component_type: "Whole Blood",
    units_requested: 1,
    urgency: "urgent",
    notes: "",
  });

  const loadData = async () => {
    try {
      const [hList, rList, dList] = await Promise.all([
        api.getHospitals(),
        api.getRequests(),
        api.getDistributions(),
      ]);
      setHospitals(hList);
      setRequests(rList);
      setDistributions(dList);
      if (hList.length > 0 && !reqForm.hospital_id) {
        setReqForm((prev) => ({ ...prev, hospital_id: String(hList[0].id) }));
      }
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    try {
      await api.createRequest({
        ...reqForm,
        hospital_id: Number(reqForm.hospital_id),
        blood_group_id: Number(reqForm.blood_group_id),
        units_requested: Number(reqForm.units_requested),
      });
      setMessage({ type: "success", text: "Hospital blood request created." });
      loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handlePreview = async (id) => {
    setMessage({ type: "", text: "" });
    try {
      const data = await api.previewMatch(id);
      setPreview(data);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleFulfill = async (id) => {
    setMessage({ type: "", text: "" });
    try {
      const res = await api.fulfillRequest(id, {
        issued_by: "Blood Bank Coordinator",
        allow_partial: true,
      });
      setPreview(null);
      setMessage({
        type: "success",
        text: `Dispatched ${res.issued_count} FEFO-matched unit(s). Request status: ${res.request.status}.`,
      });
      loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleCancel = async (id) => {
    await api.cancelRequest(id);
    setPreview(null);
    loadData();
  };

  return (
    <div>
      {message.text && (
        <div className={`alert ${message.type === "error" ? "alert-error" : "alert-success"}`}>
          {message.text}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Create Hospital Blood Request</h2>
        </div>
        <form onSubmit={handleCreateRequest} className="form-grid">
          <div className="form-field">
            <label>Hospital</label>
            <select
              required
              value={reqForm.hospital_id}
              onChange={(e) => setReqForm({ ...reqForm, hospital_id: e.target.value })}
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Blood Group</label>
            <select
              value={reqForm.blood_group_id}
              onChange={(e) => setReqForm({ ...reqForm, blood_group_id: e.target.value })}
            >
              {bloodGroups.map((bg) => (
                <option key={bg.id} value={bg.id}>{bg.group_code}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Component</label>
            <select
              value={reqForm.component_type}
              onChange={(e) => setReqForm({ ...reqForm, component_type: e.target.value })}
            >
              {COMPONENTS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Units Requested</label>
            <input
              type="number"
              min="1"
              max="50"
              required
              value={reqForm.units_requested}
              onChange={(e) => setReqForm({ ...reqForm, units_requested: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Urgency</label>
            <select
              value={reqForm.urgency}
              onChange={(e) => setReqForm({ ...reqForm, urgency: e.target.value })}
            >
              <option value="routine">Routine</option>
              <option value="urgent">Urgent</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="form-field">
            <label>Notes</label>
            <input
              value={reqForm.notes}
              onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
              placeholder="Ward / reason"
            />
          </div>
          <div className="form-field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary">Submit Request</button>
          </div>
        </form>
      </div>

      {preview && (
        <div className="card" style={{ borderColor: "var(--primary)" }}>
          <div className="card-header">
            <h2 className="card-title">
              FEFO Match Preview — {preview.request.hospital_name} ({preview.request.group_code} {preview.request.component_type})
            </h2>
            <div className="filters-row">
              {preview.candidate_bags.length > 0 && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleFulfill(preview.request.id)}
                >
                  Confirm & Dispatch {preview.candidate_bags.length} Unit(s)
                </button>
              )}
              <button className="btn btn-sm" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
          </div>
          {preview.candidate_bags.length === 0 ? (
            <p style={{ color: "var(--primary)", margin: 0 }}>
              No compatible non-expired bags are currently available.
            </p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Bag Code</th>
                  <th>Donor Group</th>
                  <th>Match Type</th>
                  <th>Expiry Date (FEFO)</th>
                </tr>
              </thead>
              <tbody>
                {preview.candidate_bags.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.bag_code}</strong></td>
                    <td>{b.group_code}</td>
                    <td>
                      {b.compatibility_priority === 1 ? "Exact Match" : "Compatible"}
                    </td>
                    <td>{b.expiry_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Hospital Requests</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Hospital</th>
              <th>Blood Group</th>
              <th>Component</th>
              <th>Progress</th>
              <th>Urgency</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td><strong>{r.hospital_name}</strong></td>
                <td><span className="blood-pill">{r.group_code}</span></td>
                <td>{r.component_type}</td>
                <td>{r.units_fulfilled} / {r.units_requested}</td>
                <td><span className={`badge badge-${r.urgency}`}>{r.urgency}</span></td>
                <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                <td>
                  {(r.status === "pending" || r.status === "partial") ? (
                    <div className="filters-row">
                      <button className="btn btn-sm" onClick={() => handlePreview(r.id)}>
                        Preview Match
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => handleFulfill(r.id)}>
                        Fulfill
                      </button>
                      <button className="btn btn-sm" onClick={() => handleCancel(r.id)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Blood Distribution Audit Log</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Issued At</th>
              <th>Hospital</th>
              <th>Bag Code</th>
              <th>Bag Group</th>
              <th>Requested Group</th>
              <th>Component</th>
              <th>Issued By</th>
            </tr>
          </thead>
          <tbody>
            {distributions.map((d) => (
              <tr key={d.id}>
                <td>{d.issued_at}</td>
                <td>{d.hospital_name}</td>
                <td><strong>{d.bag_code}</strong></td>
                <td>{d.bag_blood_group}</td>
                <td>{d.requested_blood_group}</td>
                <td>{d.component_type}</td>
                <td>{d.issued_by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
