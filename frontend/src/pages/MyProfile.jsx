import { useEffect, useState } from "react";
import { BadgeCheck, Building2, CalendarDays, Mail, Phone } from "lucide-react";
import API from "../services/api";

export default function MyProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    API.get("/employees/me")
      .then((response) => {
        if (active) setProfile(response.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load your profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="employees-message">Loading your profile...</p>;

  const { user, employee } = profile || {};

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div><p className="employees-eyebrow">YOUR ACCOUNT</p><h1>My Profile</h1><p>View your account and employee details.</p></div>
      </div>
      {error && <div className="form-error">{error}</div>}
      {user && (
        <section className="employee-detail-card">
          <div className="employee-detail-header">
            <div className="employee-detail-avatar">
              {employee?.profileImage
                ? <img src={employee.profileImage} alt={user.name} />
                : user.name?.charAt(0)?.toUpperCase() || "M"}
            </div>
            <div><h2>{user.name}</h2><p>{employee?.designation || user.role}</p></div>
            {employee?.status && <span className={`employee-status ${employee.status === "Active" ? "active" : "inactive"}`}>{employee.status}</span>}
          </div>
          <div className="employee-detail-grid">
            {employee?.employeeId && <div><BadgeCheck size={18} /><span>Employee ID<strong>{employee.employeeId}</strong></span></div>}
            <div><Mail size={18} /><span>Email<strong>{user.email}</strong></span></div>
            {employee?.phone && <div><Phone size={18} /><span>Phone<strong>{employee.phone}</strong></span></div>}
            {employee?.department && <div><Building2 size={18} /><span>Department<strong>{employee.department}</strong></span></div>}
            <div><BadgeCheck size={18} /><span>Role<strong>{user.role}</strong></span></div>
            {employee?.joiningDate && <div><CalendarDays size={18} /><span>Joining date<strong>{new Date(employee.joiningDate).toLocaleDateString()}</strong></span></div>}
            {user.joinedAt && <div><CalendarDays size={18} /><span>Account created<strong>{new Date(user.joinedAt).toLocaleDateString()}</strong></span></div>}
          </div>
          {!employee && <p className="profile-note">Your account is active. Employee contact and department details have not been added to this workspace profile.</p>}
        </section>
      )}
    </div>
  );
}
