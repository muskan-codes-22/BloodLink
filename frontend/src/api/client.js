const API_BASE = "/api/v1";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getDashboardSummary: () => request("/dashboard/summary"),
  getBloodGroups: () => request("/blood-groups"),
  getDonors: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    ).toString();
    return request(`/donors${qs ? `?${qs}` : ""}`);
  },
  createDonor: (body) => request("/donors", { method: "POST", body: JSON.stringify(body) }),
  getDonations: () => request("/donations"),
  createDonation: (body) => request("/donations", { method: "POST", body: JSON.stringify(body) }),
  getInventory: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
    ).toString();
    return request(`/inventory${qs ? `?${qs}` : ""}`);
  },
  syncExpiry: () => request("/inventory/sync-expiry", { method: "POST" }),
  updateInventoryStatus: (id, status) =>
    request(`/inventory/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  getHospitals: () => request("/hospitals"),
  createHospital: (body) => request("/hospitals", { method: "POST", body: JSON.stringify(body) }),
  getRequests: (status = "") => request(`/requests${status ? `?status=${status}` : ""}`),
  createRequest: (body) => request("/requests", { method: "POST", body: JSON.stringify(body) }),
  previewMatch: (id) => request(`/requests/${id}/match-preview`),
  fulfillRequest: (id, body) =>
    request(`/requests/${id}/fulfill`, { method: "POST", body: JSON.stringify(body) }),
  cancelRequest: (id) => request(`/requests/${id}/cancel`, { method: "PATCH" }),
  getDistributions: () => request("/distributions"),
};
