const BASE_URL = `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/api/reports`;

const fetchReport = async (endpoint, params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.append(key, value);
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : "";

  const res = await fetch(`${BASE_URL}${endpoint}${queryString}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include", // cookie auth-kku mukkiyam
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || "Failed to fetch report");
  }
  return data;
};

export const reportApi = {
  getSummary: (filters) => fetchReport("/summary", filters),
  getConversion: (filters) => fetchReport("/conversion", filters),
  getTelecallerPerformance: (filters) => fetchReport("/telecallerPerformance", filters),
  getCollegeLeads: (filters) => fetchReport("/collegeLeads", filters),
  getConsultationLeads: (filters) => fetchReport("/consultationLeads", filters),
};