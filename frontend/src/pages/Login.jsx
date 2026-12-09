
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import API from "../services/api";
import { saveAuthToken } from "../utils/auth";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(
    searchParams.get("email") || localStorage.getItem("rememberEmail") || ""
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(
    Boolean(localStorage.getItem("rememberEmail"))
  );
  const [loading, setLoading] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [verificationCode, setVerificationCode] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let response;
      if (challengeToken) {
        response = await API.post("/auth/2fa/verify", {
          challengeToken,
          code: verificationCode
        });
      } else {
        response = await API.post("/auth/login", { email, password });

        if (response.data.requiresTwoFactor) {
          setChallengeToken(response.data.challengeToken);
          if (remember) {
            localStorage.setItem("rememberEmail", email);
          } else {
            localStorage.removeItem("rememberEmail");
          }
          return;
        }
      }

      saveAuthToken(response.data.token);

      if (remember) {
        localStorage.setItem("rememberEmail", email);
      } else {
        localStorage.removeItem("rememberEmail");
      }

      alert("Login successful!");
      navigate("/dashboard");

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Login failed. Please check your details."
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
          <h1>Welcome back.</h1>
          <p>
            Manage your team, tasks and everyday work
            from one simple workspace.
          </p>
        </div>

        <div className="login-right">
          <h2>{challengeToken ? "Verify your identity" : "Sign in"}</h2>
          <p className="login-subtitle">
            {challengeToken
              ? "Enter the 6-digit code from your authenticator app."
              : "Enter your account details to continue."}
          </p>

          <form onSubmit={handleLogin}>

            {challengeToken ? (
              <>
                <label>Authenticator code</label>
                <div className="login-input">
                  <ShieldCheck size={18} />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="6-digit code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                    required
                  />
                </div>
              </>
            ) : (
              <>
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
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

                <div className="login-options">
                  <label className="remember-option">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    Remember email
                  </label>
                </div>
              </>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading
                ? "Verifying..."
                : challengeToken
                  ? "Verify and sign in"
                  : "Sign in"}
            </button>
            {challengeToken && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setChallengeToken("");
                  setVerificationCode("");
                }}
              >
                Back to sign in
              </button>
            )}

          </form>

          {!challengeToken && (
            <p className="register-link">
              Don't have an account? <Link to="/register">Create account</Link>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
