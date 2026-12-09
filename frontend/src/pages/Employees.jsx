
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Users,
  Eye,
  RefreshCw
} from "lucide-react";
import API from "../services/api";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/employees");

      const data = response.data;
      setEmployees(
        Array.isArray(data)
          ? data
          : data.employees || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load employees."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter((employee) => {
    const keyword = search.toLowerCase();

    return (
      employee.name?.toLowerCase().includes(keyword) ||
      employee.email?.toLowerCase().includes(keyword) ||
      employee.employeeId?.toLowerCase().includes(keyword) ||
      employee.department?.toLowerCase().includes(keyword)
    );
  });

  return (
    <div className="employees-page">

      <div className="employees-header">
        <div>
          <p className="employees-eyebrow">TEAM MANAGEMENT</p>
          <h1>Employees</h1>
          <p>Manage and view all your team members.</p>
        </div>

        <div className="employees-header-actions">
          <button
            className="employees-refresh"
            onClick={fetchEmployees}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link to="/add-employee" className="employees-add">
            <Plus size={17} />
            Add Employee
          </Link>
        </div>
      </div>

      <div className="employees-overview">
        <div className="employees-overview-icon">
          <Users size={23} />
        </div>

        <div>
          <h2>{loading ? "..." : employees.length}</h2>
          <p>Total Employees</p>
        </div>
      </div>

      <div className="employees-table-card">

        <div className="employees-table-heading">
          <div>
            <h2>All Employees</h2>
            <p>Employee information and work details</p>
          </div>

          <div className="employees-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="employees-error">
            {error}
          </div>
        )}

        {loading ? (
          <p className="employees-message">Loading employees...</p>
        ) : filteredEmployees.length === 0 ? (
          <div className="employees-empty">
            <Users size={35} />
            <h3>No employees found</h3>
            <p>
              Add an employee or try another search.
            </p>
            <Link to="/add-employee" className="employees-add">
              <Plus size={16} />
              Add Employee
            </Link>
          </div>
        ) : (
          <div className="employees-table-wrapper">
            <table className="employees-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee._id}>
                    <td>
                      <div className="employee-name-cell">
                        <div className="employee-avatar">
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

                        <div>
                          <strong>{employee.name}</strong>
                          <span>{employee.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{employee.employeeId || "-"}</td>
                    <td>{employee.department || "-"}</td>
                    <td>{employee.designation || "-"}</td>

                    <td>
                      <span
                        className={`employee-status ${
                          employee.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {employee.status || "Unknown"}
                      </span>
                    </td>

                    <td>
                      <Link
                        to={`/employee/${employee._id}`}
                        className="employee-view"
                        title="View employee"
                      >
                        <Eye size={17} />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
