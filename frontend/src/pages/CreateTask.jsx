import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ClipboardList, Save } from "lucide-react";
import API from "../services/api";

export default function CreateTask() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    project: "",
    assignedTo: "",
    title: "",
    description: "",
    priority: "Medium",
    dueDate: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      API.get("/team"),
      API.get("/projects")
    ]).then(([teamResponse, projectResponse]) => {
        setMembers((teamResponse.data.members || []).filter((member) => member.role === "member"));
        setProjects(projectResponse.data.projects || []);
      })
      .catch((err) => setError(err.response?.data?.message || "Unable to load task assignments."));
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "project" ? { assignedTo: "" } : {})
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.assignedTo) {
      setError("Choose a workspace Member to assign this task to.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await API.post("/tasks", form);
      navigate("/tasks");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create task.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div><p className="employees-eyebrow">TASK MANAGEMENT</p><h1>Create Task</h1><p>Assign new work to your team.</p></div>
        <Link to="/tasks" className="secondary-button"><ArrowLeft size={16} /> Back</Link>
      </div>

      <form className="workspace-form" onSubmit={handleSubmit}>
        <div className="form-section-heading">
          <div className="form-heading-icon"><ClipboardList size={20} /></div>
          <div><h2>Task details</h2><p>Fill in the task and assignment information.</p></div>
        </div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <label>Project (optional)
            <select name="project" value={form.project} onChange={updateField}>
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>{project.name}</option>
              ))}
            </select>
          </label>
          <label>Assign to Member *
            <select name="assignedTo" value={form.assignedTo} onChange={updateField} required>
              <option value="">Select a workspace Member</option>
              {(form.project
                ? (projects.find((project) => project._id === form.project)?.members || [])
                : members
              ).map((member) => (
                <option key={member._id} value={member._id}>{member.name} — {member.email}</option>
              ))}
            </select>
            {form.project && (projects.find((project) => project._id === form.project)?.members || []).length === 0 && (
              <span>Add Members to this project before assigning a project task.</span>
            )}
          </label>
          <label>Priority *
            <select name="priority" value={form.priority} onChange={updateField}>
              <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
            </select>
          </label>
          <label className="form-span-2">Task title *
            <input name="title" value={form.title} onChange={updateField} placeholder="Enter task title" required />
          </label>
          <label>Due date *
            <input type="date" name="dueDate" value={form.dueDate} onChange={updateField} required />
          </label>
          <label className="form-span-2">Description
            <textarea name="description" value={form.description} onChange={updateField} placeholder="Describe the task..." rows="5" />
          </label>
        </div>

        <div className="form-actions">
          <Link to="/tasks" className="secondary-button">Cancel</Link>
          <button type="submit" className="primary-action" disabled={loading}><Save size={16} /> {loading ? "Creating..." : "Create Task"}</button>
        </div>
      </form>
    </div>
  );
}
