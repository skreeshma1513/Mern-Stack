
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { User, Mail, LockKeyhole, Eye, EyeOff } from "lucide-react";
import API from "../services/api";
import { saveAuthToken } from "../utils/auth";

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get("invite") || "";
  const invitedRole = searchParams.get("role");
  const inviteRole = ["manager", "member"].includes(invitedRole) ? invitedRole : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState(inviteRole || "manager");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      alert("Password must be 8+ characters and include lowercase, uppercase, a number, and a symbol.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/auth/register", {
        name,
        email,
        password,
        role,
        inviteCode: inviteCode || undefined
      });

      if (response.data.token) {
        saveAuthToken(response.data.token);
        alert("Registration successful!");
        navigate("/dashboard");
      } else {
        alert("Registration successful! Please login.");
        navigate("/login");
      }

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-left">
          <p className="login-brand">PulseWork</p>
          <h1>Build your workspace.</h1>
          <p>
            Create your account and bring your team,
            tasks and daily operations together.
          </p>
        </div>

        <div className="login-right">
          <h2>Create account</h2>
          <p className="login-subtitle">
            Enter your details to get started.
          </p>

          <form onSubmit={handleRegister}>

            <label>Full name</label>
            <div className="login-input">
              <User size={18} />
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <label>Email address</label>
            <div className="login-input">
              <Mail size={18} />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>
            <div className="login-input">
              <LockKeyhole size={18} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={72}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}"
                title="Use at least 8 characters with lowercase, uppercase, a number, and a symbol."
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="login-subtitle">At least 8 characters, including lowercase, uppercase, a number, and a symbol.</p>

            <label>Account role</label>
            <div className="login-input">
              <select value={role} onChange={(e) => setRole(e.target.value)} required disabled={Boolean(inviteCode)}>
                <option value="manager">Manager (create a new workspace)</option>
                <option value="member" disabled={!inviteCode}>Member (join a workspace)</option>
              </select>
            </div>
            {inviteCode ? (
              <p className="login-subtitle">You are joining a workspace with a one-time invitation link.</p>
            ) : role === "manager" ? (
              <p className="login-subtitle">A new workspace will be created for you. You can invite Members after signup.</p>
            ) : (
              <p className="login-subtitle">To join an existing workspace, open the invitation link shared by its Manager.</p>
            )}

            <label>Confirm password</label>
            <div className="login-input">
              <LockKeyhole size={18} />
              <input
                type="password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create account"}
            </button>

          </form>

          <p className="register-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>

      </div>
    </div>
  );
}
