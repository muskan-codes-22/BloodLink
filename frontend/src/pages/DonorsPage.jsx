import { useEffect, useState } from "react";
import { api } from "../api/client";

const COMPONENTS = ["Whole Blood", "RBC", "Plasma", "Platelets"];

export default function DonorsPage({ bloodGroups }) {
  const [donors, setDonors] = useState([]);
  const [donations, setDonations] = useState([]);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const [donorForm, setDonorForm] = useState({
    full_name: "",
    blood_group_id: 1,
    date_of_birth: "1996-01-01",
    phone: "",
    email: "",
    city: "",
  });

  const [donationForm, setDonationForm] = useState({
    donor_id: "",
    donation_date: new Date().toISOString().slice(0, 10),
    volume_ml: 450,
    hemoglobin_level: 14.0,
    component_type: "Whole Blood",
    screening_status: "passed",
    notes: "",
  });

  const loadData = async () => {
    try {
      const [dList, hist] = await Promise.all([
        api.getDonors({ search, blood_group_id: groupFilter }),
        api.getDonations(),
      ]);
      setDonors(dList);
      setDonations(hist);
      if (dList.length > 0 && !donationForm.donor_id) {
        setDonationForm((prev) => ({ ...prev, donor_id: String(dList[0].id) }));
      }
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  useEffect(() => {
    loadData();
  }, [search, groupFilter]);

  const handleRegisterDonor = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    try {
      await api.createDonor({
        ...donorForm,
        blood_group_id: Number(donorForm.blood_group_id),
        email: donorForm.email || null,
      });
      setDonorForm({
        full_name: "",
        blood_group_id: 1,
        date_of_birth: "1996-01-01",
        phone: "",
        email: "",
        city: "",
      });
      setMessage({ type: "success", text: "Donor registered successfully." });
      loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const handleLogDonation = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });
    try {
      const res = await api.createDonation({
        ...donationForm,
        donor_id: Number(donationForm.donor_id),
        volume_ml: Number(donationForm.volume_ml),
        hemoglobin_level: Number(donationForm.hemoglobin_level),
      });
      const bagInfo = res.created_bag
        ? ` Created inventory bag ${res.created_bag.bag_code} (expires ${res.created_bag.expiry_date}).`
        : "";
      setMessage({ type: "success", text: `Donation recorded.${bagInfo}` });
      loadData();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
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
          <h2 className="card-title">Register New Donor</h2>
        </div>
        <form onSubmit={handleRegisterDonor} className="form-grid">
          <div className="form-field">
            <label>Full Name</label>
            <input
              required
              value={donorForm.full_name}
              onChange={(e) => setDonorForm({ ...donorForm, full_name: e.target.value })}
              placeholder="e.g. Aditi Kulkarni"
            />
          </div>
          <div className="form-field">
            <label>Blood Group</label>
            <select
              value={donorForm.blood_group_id}
              onChange={(e) => setDonorForm({ ...donorForm, blood_group_id: e.target.value })}
            >
              {bloodGroups.map((bg) => (
                <option key={bg.id} value={bg.id}>{bg.group_code}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Date of Birth</label>
            <input
              type="date"
              required
              value={donorForm.date_of_birth}
              onChange={(e) => setDonorForm({ ...donorForm, date_of_birth: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Phone</label>
            <input
              required
              value={donorForm.phone}
              onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
              placeholder="9876543210"
            />
          </div>
          <div className="form-field">
            <label>Email</label>
            <input
              type="email"
              value={donorForm.email}
              onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })}
              placeholder="optional@example.com"
            />
          </div>
          <div className="form-field">
            <label>City</label>
            <input
              required
              value={donorForm.city}
              onChange={(e) => setDonorForm({ ...donorForm, city: e.target.value })}
              placeholder="Bengaluru"
            />
          </div>
          <div className="form-field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary">Register Donor</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Log Donation (Enforces 56-Day Cooldown & Auto-Creates Bag)</h2>
        </div>
        <form onSubmit={handleLogDonation} className="form-grid">
          <div className="form-field">
            <label>Donor</label>
            <select
              required
              value={donationForm.donor_id}
              onChange={(e) => setDonationForm({ ...donationForm, donor_id: e.target.value })}
            >
              {donors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name} ({d.group_code})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Donation Date</label>
            <input
              type="date"
              required
              value={donationForm.donation_date}
              onChange={(e) => setDonationForm({ ...donationForm, donation_date: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Component</label>
            <select
              value={donationForm.component_type}
              onChange={(e) => setDonationForm({ ...donationForm, component_type: e.target.value })}
            >
              {COMPONENTS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Volume (mL)</label>
            <input
              type="number"
              min="100"
              max="600"
              required
              value={donationForm.volume_ml}
              onChange={(e) => setDonationForm({ ...donationForm, volume_ml: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Hemoglobin (g/dL)</label>
            <input
              type="number"
              step="0.1"
              min="5"
              max="22"
              required
              value={donationForm.hemoglobin_level}
              onChange={(e) => setDonationForm({ ...donationForm, hemoglobin_level: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Screening Status</label>
            <select
              value={donationForm.screening_status}
              onChange={(e) => setDonationForm({ ...donationForm, screening_status: e.target.value })}
            >
              <option value="passed">Passed</option>
              <option value="deferred">Deferred</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="form-field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary">Record Donation</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Donor Directory</h2>
          <div className="filters-row">
            <input
              placeholder="Search name, city, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
              <option value="">All Blood Groups</option>
              {bloodGroups.map((bg) => (
                <option key={bg.id} value={bg.id}>{bg.group_code}</option>
              ))}
            </select>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Group</th>
              <th>City</th>
              <th>Phone</th>
              <th>Last Donation</th>
              <th>Eligibility</th>
            </tr>
          </thead>
          <tbody>
            {donors.map((d) => (
              <tr key={d.id}>
                <td><strong>{d.full_name}</strong></td>
                <td><span className="blood-pill">{d.group_code}</span></td>
                <td>{d.city}</td>
                <td>{d.phone}</td>
                <td>{d.last_donation_date || "Never"}</td>
                <td>
                  <span className={`badge ${d.can_donate_now ? "badge-eligible" : "badge-ineligible"}`}>
                    {d.can_donate_now ? "Eligible" : "Cooldown / Ineligible"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Donation History</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Donor</th>
              <th>Group</th>
              <th>Component</th>
              <th>Volume</th>
              <th>Hb</th>
              <th>Screening</th>
            </tr>
          </thead>
          <tbody>
            {donations.map((rec) => (
              <tr key={rec.id}>
                <td>{rec.donation_date}</td>
                <td>{rec.donor_name}</td>
                <td>{rec.group_code}</td>
                <td>{rec.component_type}</td>
                <td>{rec.volume_ml} mL</td>
                <td>{rec.hemoglobin_level}</td>
                <td>
                  <span className={`badge badge-${rec.screening_status}`}>
                    {rec.screening_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
