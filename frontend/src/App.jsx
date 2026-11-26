import { useEffect, useState } from "react";
import { api } from "./api/client";
import DashboardPage from "./pages/DashboardPage";
import DonorsPage from "./pages/DonorsPage";
import InventoryPage from "./pages/InventoryPage";
import LandingPage from "./pages/LandingPage";
import RequestsPage from "./pages/RequestsPage";

const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Command Center",
    subtitle: "Real-time stock, expiry alerts, and urgent hospital needs",
    icon: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  },
  {
    id: "donors",
    label: "Donors & Donations",
    subtitle: "Donor registry, 56-day eligibility tracking, and bag intake",
    icon: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  },
  {
    id: "inventory",
    label: "Blood Inventory",
    subtitle: "Unit-level cold-chain inventory and automated expiry sync",
    icon: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
  },
  {
    id: "requests",
    label: "Requests & Dispatch",
    subtitle: "FEFO compatibility matching and immutable distribution log",
    icon: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z",
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("landing");
  const [bloodGroups, setBloodGroups] = useState([]);

  useEffect(() => {
    api.getBloodGroups().then(setBloodGroups).catch(() => {});
  }, []);

  if (activeTab === "landing") {
    return <LandingPage onEnterApp={(tab) => setActiveTab(tab || "dashboard")} />;
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="layout-shell">
      <aside className="sidebar">
        <div className="sidebar-brand" style={{ cursor: "pointer" }} onClick={() => setActiveTab("landing")}>
          <div className="brand-mark">+</div>
          <div>
            <h1>BloodLink</h1>
            <span>Inventory & Donor OS</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`sidebar-link ${activeTab === item.id ? "active" : ""}`}
              onClick={() => setActiveTab(item.id)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>
            <span className="status-dot" />
            <strong>FastAPI + SQLite</strong>
          </div>
          <div style={{ marginTop: "0.25rem", opacity: 0.85 }}>
            FEFO Matching Active
          </div>
          <button
            className="sidebar-link"
            style={{ marginTop: "0.65rem", padding: "0.45rem 0.6rem", fontSize: "0.78rem" }}
            onClick={() => setActiveTab("landing")}
          >
            ← Back to Home
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="page-header">
          <div>
            <h2>{currentNav.label}</h2>
            <p>{currentNav.subtitle}</p>
          </div>
          <div className="filters-row">
            <button className="btn btn-sm" onClick={() => setActiveTab("donors")}>
              + Log Donation
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setActiveTab("requests")}>
              + New Hospital Request
            </button>
          </div>
        </header>

        <main className="main-content">
          {activeTab === "dashboard" && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === "donors" && <DonorsPage bloodGroups={bloodGroups} />}
          {activeTab === "inventory" && <InventoryPage bloodGroups={bloodGroups} />}
          {activeTab === "requests" && <RequestsPage bloodGroups={bloodGroups} />}
        </main>
      </div>
    </div>
  );
}
