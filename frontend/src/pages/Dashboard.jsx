
import { useEffect, useState } from "react";
import {
  Users,
  CalendarCheck,
  ClipboardList,
  Clock,
  TrendingUp,
  Plus,
  ArrowUpRight,
  RefreshCw,
  FolderKanban,
  Sparkles,
  MessageCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { isManager } from "../utils/auth";

export default function Dashboard() {
  const manager = isManager();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    totalTasks: 0,
    pendingTasks: 0,
    completedTasks: 0,
    totalLeaves: 0,
    pendingLeaves: 0,
    totalProjects: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/dashboard/stats");

      setStats((previous) => ({
        ...previous,
        ...response.data
      }));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    API.get("/dashboard/stats")
      .then((response) => {
        if (active) {
          setStats((previous) => ({
            ...previous,
            ...response.data
          }));
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load dashboard statistics."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const managerStatCards = [
    {
      title: "Total Employees",
      value: stats.totalEmployees,
      icon: Users,
      description: "Registered employees"
    },
    {
      title: "Active Employees",
      value: stats.activeEmployees,
      icon: TrendingUp,
      description: "Currently active"
    },
    {
      title: "Total Tasks",
      value: stats.totalTasks,
      icon: ClipboardList,
      description: "Tasks created"
    },
    {
      title: "Pending Leaves",
      value: stats.pendingLeaves,
      icon: CalendarCheck,
      description: "Awaiting approval"
    }
  ];
  const memberStatCards = [
    { title: "Assigned Projects", value: stats.totalProjects, icon: FolderKanban, description: "Projects you can access" },
    { title: "Assigned Tasks", value: stats.totalTasks, icon: ClipboardList, description: "Tasks assigned to you" },
    { title: "Pending Tasks", value: stats.pendingTasks, icon: Clock, description: "Tasks still to complete" },
    { title: "Completed Tasks", value: stats.completedTasks, icon: CalendarCheck, description: "Your completed tasks" }
  ];
  const statCards = manager ? managerStatCards : memberStatCards;

  return (
    <div className="dashboard-page">

      <div className="dashboard-topbar">
        <div>
          <p className="dashboard-eyebrow">WORKSPACE OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="dashboard-description">
            {manager
              ? "Here's what's happening in your workspace today."
              : "Here's the progress in your assigned projects."}
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="dashboard-error">
          {error}
          <p>
            Check whether the backend server and dashboard API are running.
          </p>
        </div>
      )}

      <div className="dashboard-stats">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div className="dashboard-stat-card" key={item.title}>
              <div className="dashboard-stat-heading">
                <span>{item.title}</span>
                <div className="dashboard-stat-icon">
                  <Icon size={20} />
                </div>
              </div>

              <h2>
                {loading ? "..." : item.value ?? 0}
              </h2>

              <p>{item.description}</p>
            </div>
          );
        })}
      </div>

      <div className="dashboard-content-grid">

        <div className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Manage your workspace easily</p>
            </div>
          </div>

          <div className="dashboard-actions">

            {manager && <Link to="/add-employee" className="dashboard-action">
              <div className="dashboard-action-icon">
                <Users size={20} />
              </div>
              <div>
                <h3>Add Employee</h3>
                <p>Register a new team member</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>}

            {manager && <Link to="/create-task" className="dashboard-action">
              <div className="dashboard-action-icon">
                <Plus size={20} />
              </div>
              <div>
                <h3>Create Task</h3>
                <p>Assign work to employees</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>}

            {manager && <Link to="/attendance" className="dashboard-action">
              <div className="dashboard-action-icon">
                <Clock size={20} />
              </div>
              <div>
                <h3>Attendance</h3>
                <p>View employee attendance</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>}

            {manager && <Link to="/leaves" className="dashboard-action">
              <div className="dashboard-action-icon">
                <CalendarCheck size={20} />
              </div>
              <div>
                <h3>Leave Management</h3>
                <p>Review leave requests</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>}
            <Link to="/messages" className="dashboard-action">
              <div className="dashboard-action-icon">
                <MessageCircle size={20} />
              </div>
              <div>
                <h3>Messages</h3>
                <p>{manager ? "Chat with workspace Members" : "Chat with your Manager"}</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>

            {!manager && <>
              <Link to="/projects" className="dashboard-action">
                <div className="dashboard-action-icon"><FolderKanban size={20} /></div>
                <div><h3>My Projects</h3><p>View projects assigned to you</p></div>
                <ArrowUpRight size={18} />
              </Link>
              <Link to="/ai" className="dashboard-action">
                <div className="dashboard-action-icon"><Sparkles size={20} /></div>
                <div><h3>AI Chat</h3><p>Ask questions about your work</p></div>
                <ArrowUpRight size={18} />
              </Link>
            </>}

          </div>
        </div>

        <div className="dashboard-panel dashboard-summary">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Task Summary</h2>
              <p>Current task progress</p>
            </div>
          </div>

          <div className="summary-row">
            <span>Pending tasks</span>
            <strong>{loading ? "..." : stats.pendingTasks ?? 0}</strong>
          </div>

          <div className="summary-row">
            <span>Completed tasks</span>
            <strong>{loading ? "..." : stats.completedTasks ?? 0}</strong>
          </div>

          {manager && <div className="summary-row">
            <span>Inactive employees</span>
            <strong>{loading ? "..." : stats.inactiveEmployees ?? 0}</strong>
          </div>}

          <div className="summary-footer">
            <ClipboardList size={18} />
            Keep your team's work organised.
          </div>
        </div>

      </div>

    </div>
  );
}
