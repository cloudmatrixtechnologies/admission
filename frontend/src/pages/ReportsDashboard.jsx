import { useEffect, useState } from "react";
import { reportApi } from "../api/reportApi";

export default function ReportsDashboard({ user }) {
  // user.role: "superAdmin" | "managerAdmin" | "telecaller" | "collegeAdmin" | "consultationAdmin"
  const role = user?.role;
  const isAdmin = ["superAdmin", "managerAdmin"].includes(role);
  const canViewCollege = isAdmin || role === "collegeAdmin";
  const canViewConsultation = isAdmin || role === "consultationAdmin";

  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    assignedTelecaller: "",
    assignedAdmin: "",
    assignedAdminRole: "",
  });

  const [data, setData] = useState({
    summary: [],
    conversion: null,
    telecallers: [],
    colleges: [],
    consultations: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReports = async () => {
    setLoading(true);
    setError("");

    try {
      const requests = [
        reportApi.getSummary(filters),
        reportApi.getConversion(filters),
        isAdmin ? reportApi.getTelecallerPerformance(filters) : Promise.resolve(null),
        canViewCollege ? reportApi.getCollegeLeads(filters) : Promise.resolve(null),
        canViewConsultation ? reportApi.getConsultationLeads(filters) : Promise.resolve(null),
      ];

      const [summaryRes, conversionRes, telecallerRes, collegeRes, consultationRes] =
        await Promise.all(requests);

      setData({
        summary: summaryRes?.report || [],
        conversion: conversionRes?.report?.[0] || {
          totalLeads: 0,
          convertedLeads: 0,
          nonConvertedLeads: 0,
          conversionPercentage: 0,
        },
        telecallers: telecallerRes?.report || [],
        colleges: collegeRes?.report || [],
        consultations: consultationRes?.report || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role) loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const handleChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadReports();
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1200px", margin: "0 auto" }}>
      <h1>Reports Dashboard</h1>

      {/* Filter Bar */}
      <form onSubmit={handleFilterSubmit} style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
        <input type="date" name="startDate" value={filters.startDate} onChange={handleChange} />
        <input type="date" name="endDate" value={filters.endDate} onChange={handleChange} />

        {isAdmin && (
          <>
            <input
              type="text"
              name="assignedTelecaller"
              placeholder="Telecaller ID (optional)"
              value={filters.assignedTelecaller}
              onChange={handleChange}
            />
            <select name="assignedAdminRole" value={filters.assignedAdminRole} onChange={handleChange}>
              <option value="">All Admin Roles</option>
              <option value="collegeAdmin">College Admin</option>
              <option value="consultationAdmin">Consultation Admin</option>
            </select>
          </>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Loading..." : "Apply Filters"}
        </button>
      </form>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {/* Conversion Overview */}
      {data.conversion && (
        <section style={{ marginBottom: "24px" }}>
          <h2>Lead Conversion</h2>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <div>Total Leads: <strong>{data.conversion.totalLeads}</strong></div>
            <div>Converted: <strong>{data.conversion.convertedLeads}</strong></div>
            <div>Non-Converted: <strong>{data.conversion.nonConvertedLeads}</strong></div>
            <div>Rate: <strong>{Number(data.conversion.conversionPercentage).toFixed(2)}%</strong></div>
          </div>
        </section>
      )}

      {/* Lead Summary by Status */}
      <section style={{ marginBottom: "24px" }}>
        <h2>Lead Summary (By Status)</h2>
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {data.summary.map((item) => (
              <tr key={item._id || "unknown"}>
                <td>{item._id || "Unassigned"}</td>
                <td>{item.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Telecaller Performance (superAdmin & managerAdmin only) */}
      {isAdmin && (
        <section style={{ marginBottom: "24px" }}>
          <h2>Telecaller Performance</h2>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Total Leads</th>
                <th>Total Follow-ups</th>
                <th>Interested</th>
                <th>Follow-up</th>
                <th>Accepted</th>
                <th>Rejected</th>
                <th>Converted</th>
              </tr>
            </thead>
            <tbody>
              {data.telecallers.map((t) => (
                <tr key={t.telecallerId}>
                  <td>{t.telecallerName || "N/A"}</td>
                  <td>{t.telecallerMobile || "N/A"}</td>
                  <td>{t.totalLeads}</td>
                  <td>{t.totalFollowUps}</td>
                  <td>{t.interestedLeads}</td>
                  <td>{t.followUpLeads}</td>
                  <td>{t.acceptedLeads}</td>
                  <td>{t.rejectedLeads}</td>
                  <td>{t.convertedLeads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* College Leads */}
      {canViewCollege && (
        <section style={{ marginBottom: "24px" }}>
          <h2>College Leads</h2>
          <table>
            <thead>
              <tr>
                <th>College</th>
                <th>Total Leads</th>
              </tr>
            </thead>
            <tbody>
              {data.colleges.map((c) => (
                <tr key={c.collegeId}>
                  <td>{c.collegeName || "Unknown College"}</td>
                  <td>{c.totalLeads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Consultation Leads */}
      {canViewConsultation && (
        <section>
          <h2>Consultation Leads</h2>
          <table>
            <thead>
              <tr>
                <th>Admin Name</th>
                <th>Total Leads</th>
                <th>Converted Leads</th>
              </tr>
            </thead>
            <tbody>
              {data.consultations.map((c) => (
                <tr key={c.adminId}>
                  <td>{c.adminName || "Unknown Admin"}</td>
                  <td>{c.totalLeads}</td>
                  <td>{c.convertedLeads}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}