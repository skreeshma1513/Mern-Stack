import { useEffect, useState } from "react";
import { CalendarDays, RefreshCw, Search } from "lucide-react";
import API from "../services/api";

export default function LeaveManagement() {
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ employee: "", leaveType: "Casual", fromDate: "", toDate: "", reason: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [employeeResponse, leaveResponse] = await Promise.all([API.get("/employees"), API.get("/leaves")]);
      setEmployees(employeeResponse.data.employees || employeeResponse.data || []);
      setLeaves(leaveResponse.data.leaves || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load leave requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);
  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submitLeave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await API.post("/leaves", form);
      setForm({ employee: "", leaveType: "Casual", fromDate: "", toDate: "", reason: "" });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit leave.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/leaves/${id}/status`, { status });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update leave.");
    }
  };

  const filtered = leaves.filter((leave) => leave.employee?.name?.toLowerCase().includes(search.toLowerCase()) || leave.leaveType?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="employees-page">
      <div className="employees-header"><div><p className="employees-eyebrow">TEAM OPERATIONS</p><h1>Leave Management</h1><p>Submit and review employee leave requests.</p></div><button className="employees-refresh" onClick={loadData} disabled={loading}><RefreshCw size={16} /> Refresh</button></div>

      <form className="attendance-mark-card" onSubmit={submitLeave}>
        <div className="form-section-heading"><div className="form-heading-icon"><CalendarDays size={20} /></div><div><h2>New leave request</h2><p>Submit leave details for an employee.</p></div></div>
        {error && <div className="form-error">{error}</div>}
        <div className="leave-form-grid">
          <label>Employee<select name="employee" value={form.employee} onChange={updateField} required><option value="">Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
          <label>Leave type<select name="leaveType" value={form.leaveType} onChange={updateField}><option>Casual</option><option>Sick</option><option>Earned</option><option>Other</option></select></label>
          <label>From date<input type="date" name="fromDate" value={form.fromDate} onChange={updateField} required /></label>
          <label>To date<input type="date" name="toDate" value={form.toDate} onChange={updateField} required /></label>
          <label className="form-span-2">Reason<input name="reason" value={form.reason} onChange={updateField} placeholder="Reason for leave" required /></label>
          <button type="submit" className="primary-action" disabled={saving}>{saving ? "Submitting..." : "Submit Leave"}</button>
        </div>
      </form>

      <div className="employees-table-card">
        <div className="employees-table-heading"><div><h2>Leave requests</h2><p>Review and update request status</p></div><div className="employees-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leave requests..." /></div></div>
        {loading ? <p className="employees-message">Loading leave requests...</p> : filtered.length === 0 ? (
          <div className="employees-empty"><CalendarDays size={35} /><h3>No leave requests</h3><p>Submit a leave request using the form above.</p></div>
        ) : (
          <div className="employees-table-wrapper"><table className="employees-table"><thead><tr><th>Employee</th><th>Type</th><th>Duration</th><th>Reason</th><th>Status</th></tr></thead><tbody>{filtered.map((leave) => (
            <tr key={leave._id}><td><strong>{leave.employee?.name || "-"}</strong><span className="table-subtext">{leave.employee?.employeeId || "-"}</span></td><td>{leave.leaveType}</td><td>{leave.fromDate} - {leave.toDate}</td><td>{leave.reason}</td><td><select className="status-select" value={leave.status} onChange={(event) => updateStatus(leave._id, event.target.value)}><option>Pending</option><option>Approved</option><option>Rejected</option></select></td></tr>
          ))}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
