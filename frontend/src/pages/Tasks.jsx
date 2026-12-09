import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardList, Plus, RefreshCw, Search } from "lucide-react";
import API from "../services/api";
import { isManager } from "../utils/auth";
import { connectWorkspaceSocket } from "../services/workspaceSocket";

export default function Tasks() {
  const manager = isManager();
  const [searchParams] = useSearchParams();
  const projectFilter = searchParams.get("project");
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/tasks");
      setTasks(response.data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    API.get("/tasks")
      .then((response) => {
        if (active) setTasks(response.data.tasks || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load tasks.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const socket = connectWorkspaceSocket();
    if (!socket) return undefined;

    socket.on("connect", loadTasks);
    socket.on("task:changed", loadTasks);
    return () => {
      socket.off("connect", loadTasks);
      socket.off("task:changed", loadTasks);
      socket.disconnect();
    };
  }, [loadTasks]);

  const updateStatus = async (id, status) => {
    try {
      await API.put(`/tasks/${id}/status`, { status });
      loadTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update task.");
    }
  };

  const filtered = tasks.filter((task) => {
    const projectId = task.project?._id || task.project;
    return (!projectFilter || projectId === projectFilter) && (
      task.title?.toLowerCase().includes(search.toLowerCase()) ||
      task.employee?.name?.toLowerCase().includes(search.toLowerCase()) ||
      task.assignedTo?.name?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="employees-page">
      <div className="employees-header">
        <div><p className="employees-eyebrow">TASK MANAGEMENT</p><h1>Tasks</h1><p>{manager ? "Assign and monitor workspace tasks." : "View and update tasks assigned to you."}</p></div>
        <div className="employees-header-actions">
          <button className="employees-refresh" onClick={loadTasks} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          {manager && <Link to="/create-task" className="employees-add"><Plus size={17} /> Create Task</Link>}
        </div>
      </div>

      <div className="employees-overview"><div className="employees-overview-icon"><ClipboardList size={23} /></div><div><h2>{loading ? "..." : tasks.length}</h2><p>Total Tasks</p></div></div>

      <div className="employees-table-card">
        <div className="employees-table-heading">
          <div><h2>{manager ? "Workspace tasks" : "Your assigned tasks"}</h2><p>Members can update the status of their assigned tasks.</p></div>
          <div className="employees-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks..." /></div>
        </div>
        {error && <div className="employees-error">{error}</div>}
        {loading ? <p className="employees-message">Loading tasks...</p> : filtered.length === 0 ? (
          <div className="employees-empty"><ClipboardList size={35} /><h3>No tasks found</h3><p>{manager ? "Create a task or try another search." : "Ask your Manager to assign a task to you."}</p>{manager && <Link to="/create-task" className="employees-add"><Plus size={16} /> Create Task</Link>}</div>
        ) : (
          <div className="employees-table-wrapper">
            <table className="employees-table">
              <thead><tr><th>Task</th><th>Assigned to</th><th>Project</th><th>Priority</th><th>Due date</th><th>Status</th></tr></thead>
              <tbody>{filtered.map((task) => (
                <tr key={task._id}>
                  <td><strong>{task.title}</strong><span className="table-subtext">{task.description || "-"}</span></td>
                  <td>{task.assignedTo?.name || task.employee?.name || "-"}</td>
                  <td>{task.project?.name || "-"}</td>
                  <td><span className={`badge badge-${task.priority?.toLowerCase()}`}>{task.priority}</span></td>
                  <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "-"}</td>
                  <td><select className="status-select" value={task.status} disabled={!task.canEdit} onChange={(event) => updateStatus(task._id, event.target.value)}><option>Pending</option><option>In Progress</option><option>Completed</option></select></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
