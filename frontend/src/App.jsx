

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import AddEmployee from "./pages/AddEmployee";
import EmployeeDetails from "./pages/EmployeeDetails";
import Attendance from "./pages/Attendance";
import LeaveManagement from "./pages/LeaveManagement";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import SecuritySettings from "./pages/SecuritySettings";
import Projects from "./pages/Projects";
import Team from "./pages/Team";
import AI from "./pages/AI";
import MyProfile from "./pages/MyProfile";
import Messages from "./pages/Messages";
import { getAuthToken, isManager } from "./utils/auth";

import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";

import "./App.css";

function ProtectedLayout() {
  const token = getAuthToken();
  return token ? <AdminLayout /> : <Navigate to="/login" replace />;
}

function AdminLayout() {
  const manager = isManager();

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="admin-main">
        <Navbar />
        <main className="admin-content">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="employees" element={manager ? <Employees /> : <Navigate to="/dashboard" replace />} />
            <Route path="add-employee" element={manager ? <AddEmployee /> : <Navigate to="/dashboard" replace />} />
            <Route path="employee/:id" element={manager ? <EmployeeDetails /> : <Navigate to="/dashboard" replace />} />
            <Route path="attendance" element={manager ? <Attendance /> : <Navigate to="/dashboard" replace />} />
            <Route path="leaves" element={manager ? <LeaveManagement /> : <Navigate to="/dashboard" replace />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="create-task" element={manager ? <CreateTask /> : <Navigate to="/dashboard" replace />} />
            <Route path="security" element={<SecuritySettings />} />
            <Route path="projects" element={<Projects />} />
            <Route path="team" element={manager ? <Team /> : <Navigate to="/dashboard" replace />} />
            <Route path="ai" element={<AI />} />
            <Route path="profile" element={manager ? <Navigate to="/dashboard" replace /> : <MyProfile />} />
            <Route path="messages" element={<Messages />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/*" element={<ProtectedLayout />} />
      </Routes>
    </BrowserRouter>
  );
}
