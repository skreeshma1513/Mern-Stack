import { useEffect, useState } from "react";
import { Copy, LockKeyhole, Mail, User, UserPlus } from "lucide-react";
import API from "../services/api";

const initialAccount = { name: "", email: "", password: "" };

export default function Team() {
  const [members, setMembers] = useState([]);
  const [account, setAccount] = useState(initialAccount);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [createdAccount, setCreatedAccount] = useState(null);
  const [inviteRole, setInviteRole] = useState("member");
  const [inviteCode, setInviteCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const inviteLink = inviteCode
    ? `${window.location.origin}/register?invite=${encodeURIComponent(inviteCode)}&role=${inviteRole}`
    : "";

  useEffect(() => {
    let active = true;
    API.get("/team")
      .then((response) => {
        if (active) setMembers(response.data.members || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load team members.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const createInvite = async () => {
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const response = await API.post("/team/invites", { role: inviteRole });
      setInviteCode(response.data.inviteCode);
      setExpiresAt(response.data.expiresAt);
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create invitation.");
    } finally {
      setWorking(false);
    }
  };

  const createMember = async (event) => {
    event.preventDefault();
    if (account.password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setCreatingAccount(true);
    setError("");
    setMessage("");
    setCreatedAccount(null);
    try {
      const response = await API.post("/team/users", account);
      setCreatedAccount(response.data.user);
      setMembers((current) => [response.data.user, ...current]);
      setAccount(initialAccount);
      setConfirmPassword("");
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the member account.");
    } finally {
      setCreatingAccount(false);
    }
  };

  const openMemberLogin = () => {
    if (!createdAccount) return;
    const loginUrl = `${window.location.origin}/login?email=${encodeURIComponent(createdAccount.email)}`;
    window.open(loginUrl, "_blank", "noopener,noreferrer");
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setMessage("Invitation link copied.");
    } catch {
      setError("Could not copy the link. Select and copy it manually.");
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div>
          <p className="employees-eyebrow">WORKSPACE ACCESS</p>
          <h1>Team & accounts</h1>
          <p>Create Member accounts directly or invite people with a one-time link.</p>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}
      {message && <p role="status">{message}</p>}

      <section className="workspace-form">
        <div className="form-section-heading">
          <div className="form-heading-icon"><UserPlus size={20} /></div>
          <div><h2>Create a Member account</h2><p>Create login credentials for a workspace Member.</p></div>
        </div>
        <form onSubmit={createMember}>
          <div className="form-grid">
            <label>Member name *
              <div className="team-account-input"><User size={17} /><input value={account.name} onChange={(event) => setAccount((current) => ({ ...current, name: event.target.value }))} maxLength={100} required /></div>
            </label>
            <label>Email address *
              <div className="team-account-input"><Mail size={17} /><input type="email" value={account.email} onChange={(event) => setAccount((current) => ({ ...current, email: event.target.value }))} maxLength={254} required /></div>
            </label>
            <label className="form-span-2">Temporary password *
              <div className="team-account-input"><LockKeyhole size={17} /><input type="password" value={account.password} onChange={(event) => setAccount((current) => ({ ...current, password: event.target.value }))} minLength={8} maxLength={72} pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}" title="Use at least 8 characters with lowercase, uppercase, a number, and a symbol." required /></div>
            </label>
            <label className="form-span-2">Confirm password *
              <div className="team-account-input"><LockKeyhole size={17} /><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} required /></div>
            </label>
          </div>
          <p className="team-account-hint">Share the email and password with the Member. They can sign in in a separate tab.</p>
          <div className="form-actions">
            {createdAccount && <button type="button" className="secondary-button" onClick={openMemberLogin}>Open Member login in new tab</button>}
            <button type="submit" className="primary-action" disabled={creatingAccount}>
              <UserPlus size={16} /> {creatingAccount ? "Creating account..." : "Create Member account"}
            </button>
          </div>
        </form>
      </section>

      <section className="workspace-form">
        <div className="form-section-heading">
          <div className="form-heading-icon"><UserPlus size={20} /></div>
          <div><h2>Create a team invitation</h2><p>Share the one-time link privately; it grants access to your workspace.</p></div>
        </div>
        <label>Role to invite
          <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value)}>
            <option value="member">Member</option>
            <option value="manager">Manager</option>
          </select>
        </label>
        <button type="button" className="primary-action" onClick={createInvite} disabled={working}>
          <UserPlus size={16} /> {working ? "Creating..." : `Create ${inviteRole} invitation`}
        </button>
        {inviteCode && (
          <div className="form-grid">
            <label className="form-span-2">One-time invitation link
              <input value={inviteLink} readOnly />
            </label>
            <button type="button" className="secondary-button" onClick={copyInvite}>
              <Copy size={16} /> Copy link
            </button>
            <p>Expires {new Date(expiresAt).toLocaleString()}. The invitation can be used once.</p>
          </div>
        )}
      </section>

      <section className="employees-table-card">
        <div className="employees-table-heading"><h2>Workspace team</h2></div>
        {loading ? <p className="employees-message">Loading members...</p> : members.length === 0 ? (
          <p className="employees-message">No Members have joined yet.</p>
        ) : (
          <div className="employees-table-wrapper">
            <table className="employees-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member._id}>
                    <td>{member.name}</td>
                    <td>{member.email}</td>
                    <td>{member.role}</td>
                    <td>{new Date(member.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
