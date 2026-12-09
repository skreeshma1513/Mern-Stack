import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, Plus, Save } from "lucide-react";
import API from "../services/api";
import { isManager } from "../utils/auth";

const emptyForm = {
  name: "",
  description: "",
  status: "Active",
  members: []
};

export default function Projects() {
  const manager = isManager();
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadProjects = () => {
    setLoading(true);
    setError("");

    const requests = [API.get("/projects")];
    if (manager) requests.push(API.get("/team"));

    Promise.all(requests)
      .then(([projectResponse, teamResponse]) => {
        setProjects(projectResponse.data.projects || []);
        setMembers((teamResponse?.data.members || []).filter((member) => member.role === "member"));
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Unable to load projects.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    const requests = [API.get("/projects")];
    if (manager) requests.push(API.get("/team"));

    Promise.all(requests)
      .then(([projectResponse, teamResponse]) => {
        if (!active) return;
        setProjects(projectResponse.data.projects || []);
        setMembers((teamResponse?.data.members || []).filter((member) => member.role === "member"));
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [manager]);

  const submitProject = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editingId) {
        await API.put(`/projects/${editingId}`, form);
      } else {
        await API.post("/projects", form);
      }
      setForm(emptyForm);
      setEditingId("");
      loadProjects();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  };

  const editProject = (project) => {
    setEditingId(project._id);
    setForm({
      name: project.name,
      description: project.description || "",
      status: project.status,
      members: (project.members || []).map((member) => member._id)
    });
  };

  const cancelEdit = () => {
    setEditingId("");
    setForm(emptyForm);
  };

  return (
    <div className="employees-page">
      <div className="employees-header">
        <div>
          <p className="employees-eyebrow">PROJECT WORKSPACE</p>
          <h1>Projects</h1>
          <p>{manager ? "Create projects and assign workspace members." : "Projects assigned to you."}</p>
        </div>
      </div>

      {error && <div className="employees-error">{error}</div>}

      {manager && (
        <form className="workspace-form" onSubmit={submitProject}>
          <div className="form-section-heading">
            <div className="form-heading-icon"><Plus size={20} /></div>
            <div>
              <h2>{editingId ? "Edit project" : "Add project"}</h2>
              <p>Only workspace Members can be assigned to projects.</p>
            </div>
          </div>
          <div className="form-grid">
            <label>Project name *
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                maxLength={120}
                required
              />
            </label>
            <label>Status
              <select
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
              >
                <option>Planning</option>
                <option>Active</option>
                <option>Completed</option>
              </select>
            </label>
            <label className="form-span-2">Description
              <textarea
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                maxLength={2000}
                rows="3"
              />
            </label>
            <label className="form-span-2">Assign members
              <select
                multiple
                size={Math.min(Math.max(members.length, 2), 5)}
                value={form.members}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  members: Array.from(event.target.selectedOptions, (option) => option.value)
                }))}
              >
                {members.map((member) => (
                  <option key={member._id} value={member._id}>{member.name} — {member.email}</option>
                ))}
              </select>
              {members.length === 0 && <span>Invite Members from the Team invitations page first.</span>}
            </label>
          </div>
          <div className="form-actions">
            {editingId && <button type="button" className="secondary-button" onClick={cancelEdit}>Cancel edit</button>}
            <button type="submit" className="primary-action" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : editingId ? "Save changes" : "Add project"}
            </button>
          </div>
        </form>
      )}

      <div className="employees-table-card">
        <div className="employees-table-heading">
          <div><h2>{manager ? "Workspace projects" : "Assigned projects"}</h2></div>
        </div>
        {loading ? (
          <p className="employees-message">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="employees-empty">
            <FolderKanban size={35} />
            <h3>No projects found</h3>
            <p>{manager ? "Add a project and assign Members to it." : "Ask your Manager to assign you to a project."}</p>
          </div>
        ) : (
          <div className="employees-table-wrapper">
            <table className="employees-table">
              <thead><tr><th>Project</th><th>Status</th><th>Members</th><th>Tasks</th>{manager && <th>Action</th>}</tr></thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project._id}>
                    <td><strong>{project.name}</strong><span className="table-subtext">{project.description || "-"}</span></td>
                    <td>{project.status}</td>
                    <td>{(project.members || []).map((member) => member.name).join(", ") || "No members assigned"}</td>
                    <td><Link to={`/tasks?project=${project._id}`}>View tasks</Link></td>
                    {manager && <td><button type="button" className="secondary-button" onClick={() => editProject(project)}>Edit</button></td>}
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
