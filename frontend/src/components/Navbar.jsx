
import { Bell, Search, UserCircle } from "lucide-react";
import { isManager } from "../utils/auth";

export default function Navbar() {
  const manager = isManager();

  return (
    <header className="app-navbar">

      <div className="navbar-search">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search your workspace..."
        />
      </div>

      <div className="navbar-right">
        <button
          className="navbar-icon-button"
          type="button"
          title="Notifications"
        >
          <Bell size={19} />
        </button>

        <div className="navbar-divider"></div>

        <div className="navbar-profile">
          <div className="profile-avatar">
            <UserCircle size={22} />
          </div>

          <div className="profile-info">
            <strong>{manager ? "Administrator" : "Workspace Member"}</strong>
            <span>{manager ? "Workspace Admin" : "Member account"}</span>
          </div>
        </div>
      </div>

    </header>
  );
}
