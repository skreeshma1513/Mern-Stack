import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, UserPlus } from "lucide-react";
import API from "../services/api";

const initialForm = {
  employeeId: "",
  name: "",
  email: "",
  password: "",
  phone: "",
  department: "",
  designation: "",
  joiningDate: "",
  status: "Active"
};

export default function AddEmployee() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [profileImage, setProfileImage] = useState(null);

  const updateField = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      if (profileImage) formData.append("profileImage", profileImage);

      await API.post("/employees", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      navigate("/employees");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to add employee.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div>
          <p className="employees-eyebrow">TEAM MANAGEMENT</p>
          <h1>Add Employee</h1>
          <p>Create an employee profile and their individual workspace login.</p>
        </div>
        <Link to="/employees" className="secondary-button">
          <ArrowLeft size={16} /> Back
        </Link>
      </div>

      <form className="workspace-form" onSubmit={handleSubmit}>
        <div className="form-section-heading">
          <div className="form-heading-icon"><UserPlus size={20} /></div>
          <div><h2>Employee information and login</h2><p>The employee email is their individual sign-in ID.</p></div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="form-grid">
          <label>Employee ID *
            <input name="employeeId" value={form.employeeId} onChange={updateField} placeholder="EMP-001" required />
          </label>
          <label>Full name *
            <input name="name" value={form.name} onChange={updateField} placeholder="Employee name" required />
          </label>
          <label>Email address *
            <input type="email" name="email" value={form.email} onChange={updateField} placeholder="name@company.com" required />
          </label>
          <label>Initial password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              minLength={8}
              maxLength={72}
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}"
              title="Use at least 8 characters with lowercase, uppercase, a number, and a symbol."
              autoComplete="new-password"
            />
          </label>
          <label>Phone number *
            <input name="phone" value={form.phone} onChange={updateField} placeholder="+91 98765 43210" required />
          </label>
          <label>Department *
            <input name="department" value={form.department} onChange={updateField} placeholder="Engineering" required />
          </label>
          <label>Designation *
            <input name="designation" value={form.designation} onChange={updateField} placeholder="Software Engineer" required />
          </label>
          <label>Joining date *
            <input type="date" name="joiningDate" value={form.joiningDate} onChange={updateField} required />
          </label>
          <label>Status
            <select name="status" value={form.status} onChange={updateField}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
          <label>Profile image
            <input
              type="file"
              name="profileImage"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setProfileImage(event.target.files?.[0] || null)}
            />
          </label>
        </div>
        <p className="login-subtitle">
          Required for a new account. If this email already belongs to a Member in your workspace, their existing password will stay unchanged.
        </p>

        <div className="form-actions">
          <Link to="/employees" className="secondary-button">Cancel</Link>
          <button type="submit" className="primary-action" disabled={loading}>
            <Save size={16} /> {loading ? "Creating..." : "Create Employee & Login"}
          </button>
        </div>
      </form>
    </div>
  );
}
