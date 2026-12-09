
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  CalendarDays,
  LogOut,
  BriefcaseBusiness,
  ShieldCheck,
  FolderKanban,
  Sparkles,
  UserPlus,
  UserRound,
  MessageCircle
} from "lucide-react";
import { clearAuthToken, isManager } from "../utils/auth";

export default function Sidebar() {
  const navigate = useNavigate();

  const commonMenuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard
    },
    {
      name: "Projects",
      path: "/projects",
      icon: FolderKanban
    },
    {
      name: "AI Chat",
      path: "/ai",
      icon: Sparkles
    },
    {
      name: "Tasks",
      path: "/tasks",
      icon: ClipboardList
    },
    {
      name: "Messages",
      path: "/messages",
      icon: MessageCircle
    },
    {
      name: "Security",
      path: "/security",
      icon: ShieldCheck
    }
  ];

  const managerMenuItems = [
    commonMenuItems[0],
    {
      name: "Employees",
      path: "/employees",
      icon: Users
    },
    {
      name: "Attendance",
      path: "/attendance",
      icon: CalendarCheck
    },
    {
      name: "Leave Management",
      path: "/leaves",
      icon: CalendarDays
    },
    commonMenuItems[1],
    commonMenuItems[2],
    commonMenuItems[3],
    commonMenuItems[4],
    {
      name: "Team & accounts",
      path: "/team",
      icon: UserPlus
    },
    commonMenuItems[5]
  ];
  const menuItems = isManager()
    ? managerMenuItems
    : [
        commonMenuItems[0],
        commonMenuItems[1],
        { name: "My Profile", path: "/profile", icon: UserRound },
        commonMenuItems[2],
        commonMenuItems[3],
        commonMenuItems[4],
        commonMenuItems[5]
      ];

  const handleLogout = () => {
    clearAuthToken();
    navigate("/login");
  };

  return (
    <aside className="app-sidebar">

      <div className="sidebar-brand">
        <div className="brand-icon">
          <BriefcaseBusiness size={22} />
        </div>

        <div>
          <h2>PulseWork</h2>
          <span>WORKSPACE</span>
        </div>
      </div>

      <div className="sidebar-section-title">
        MAIN MENU
      </div>

      <nav className="sidebar-navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-workspace">
          <div className="workspace-dot"></div>
          <div>
            <strong>My Workspace</strong>
            <span>Management Portal</span>
          </div>
        </div>

        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>

    </aside>
  );
}
