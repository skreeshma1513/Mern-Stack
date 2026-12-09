import { useEffect, useState } from "react";
import { ArrowLeft, Mail, Phone, Building2, BadgeCheck, CalendarDays, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import API from "../services/api";

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    API.get(`/employees/${id}`)
      .then((response) => setEmployee(response.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load employee."))
      .finally(() => setLoading(false));
  }, [id]);

  const deleteEmployee = async () => {
    if (!window.confirm("Delete this employee?")) return;
    try {
      await API.delete(`/employees/${id}`);
      navigate("/employees");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete employee.");
    }
  };

  if (loading) return <p className="employees-message">Loading employee...</p>;

  return (
    <div className="form-page">
      <div className="page-heading-row"><div><p className="employees-eyebrow">EMPLOYEE PROFILE</p><h1>Employee Details</h1><p>View employee information and work status.</p></div><Link to="/employees" className="secondary-button"><ArrowLeft size={16} /> Back</Link></div>
      {error && <div className="form-error">{error}</div>}
      {employee && (
        <div className="employee-detail-card">
          <div className="employee-detail-header">
            <div className="employee-detail-avatar">
              {employee.profileImage ? (
                <img
                  src={employee.profileImage}
                  alt={employee.name}
                  style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
                />
              ) : (
                employee.name?.charAt(0)?.toUpperCase() || "E"
              )}
            </div>
            <div><h2>{employee.name}</h2><p>{employee.employeeId} · {employee.designation}</p></div>
            <span className={`employee-status ${employee.status === "Active" ? "active" : "inactive"}`}>{employee.status}</span>
          </div>
          <div className="employee-detail-grid">
            <div><Mail size={18} /><span>Email<strong>{employee.email}</strong></span></div>
            <div><Phone size={18} /><span>Phone<strong>{employee.phone}</strong></span></div>
            <div><Building2 size={18} /><span>Department<strong>{employee.department}</strong></span></div>
            <div><BadgeCheck size={18} /><span>Designation<strong>{employee.designation}</strong></span></div>
            <div><CalendarDays size={18} /><span>Joining date<strong>{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString() : "-"}</strong></span></div>
          </div>
          <div className="employee-detail-actions"><button type="button" className="danger-button" onClick={deleteEmployee}><Trash2 size={16} /> Delete Employee</button></div>
        </div>
      )}
    </div>
  );
}
