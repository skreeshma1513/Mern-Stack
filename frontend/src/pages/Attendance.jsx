import { useEffect, useState } from "react";
import { CalendarCheck, RefreshCw, Search } from "lucide-react";
import API from "../services/api";

export default function Attendance() {
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ employee: "", date: new Date().toISOString().slice(0, 10), status: "Present", remarks: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [employeeResponse, attendanceResponse] = await Promise.all([API.get("/employees"), API.get("/attendance")]);
      setEmployees(employeeResponse.data.employees || employeeResponse.data || []);
      setRecords(attendanceResponse.data.attendance || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load attendance.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const markAttendance = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await API.post("/attendance", form);
      setForm((current) => ({ ...current, employee: "", remarks: "" }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to mark attendance.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = records.filter((record) =>
    record.employee?.name?.toLowerCase().includes(search.toLowerCase()) ||
    record.employee?.employeeId?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="employees-page">
      <div className="employees-header">
        <div><p className="employees-eyebrow">DAILY OPERATIONS</p><h1>Attendance</h1><p>Mark and review employee attendance.</p></div>
        <button className="employees-refresh" onClick={loadData} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </div>

      <form className="attendance-mark-card" onSubmit={markAttendance}>
        <div className="form-section-heading"><div className="form-heading-icon"><CalendarCheck size={20} /></div><div><h2>Mark attendance</h2><p>Add a daily attendance record.</p></div></div>
        {error && <div className="form-error">{error}</div>}
        <div className="attendance-form-grid">
          <label>Employee<select name="employee" value={form.employee} onChange={updateField} required><option value="">Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
          <label>Date<input type="date" name="date" value={form.date} onChange={updateField} required /></label>
          <label>Status<select name="status" value={form.status} onChange={updateField}><option>Present</option><option>Absent</option><option>Half Day</option><option>Leave</option></select></label>
          <label>Remarks<input name="remarks" value={form.remarks} onChange={updateField} placeholder="Optional note" /></label>
          <button type="submit" className="primary-action" disabled={saving}>{saving ? "Saving..." : "Mark Attendance"}</button>
        </div>
      </form>

      <div className="employees-table-card">
        <div className="employees-table-heading"><div><h2>Attendance records</h2><p>Most recent entries first</p></div><div className="employees-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search attendance..." /></div></div>
        {loading ? <p className="employees-message">Loading attendance...</p> : filtered.length === 0 ? (
          <div className="employees-empty"><CalendarCheck size={35} /><h3>No attendance records</h3><p>Mark attendance using the form above.</p></div>
        ) : (
          <div className="employees-table-wrapper"><table className="employees-table"><thead><tr><th>Employee</th><th>Date</th><th>Status</th><th>Remarks</th></tr></thead><tbody>{filtered.map((record) => (
            <tr key={record._id}><td><strong>{record.employee?.name || "-"}</strong><span className="table-subtext">{record.employee?.employeeId || "-"}</span></td><td>{record.date ? new Date(record.date).toLocaleDate?.() || record.date : "-"}</td><td><span className={`attendance-status ${record.status?.toLowerCase().replace(" ", "-")}`}>{record.status}</span></td><td>{record.remarks || "-"}</td></tr>
          ))}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
