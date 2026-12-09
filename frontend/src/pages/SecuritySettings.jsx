import { useEffect, useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import API from "../services/api";

export default function SecuritySettings() {
  const [enabled, setEnabled] = useState(false);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    API.get("/auth/2fa/status")
      .then((response) => {
        if (active) setEnabled(response.data.enabled);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load security settings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const beginSetup = async () => {
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const response = await API.post("/auth/2fa/setup");
      setSetup(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to start authenticator setup.");
    } finally {
      setWorking(false);
    }
  };

  const enable = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError("");
    setMessage("");
    try {
      await API.post("/auth/2fa/enable", { code });
      setEnabled(true);
      setSetup(null);
      setCode("");
      setMessage("Two-factor authentication is enabled.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to enable two-factor authentication.");
    } finally {
      setWorking(false);
    }
  };

  const disable = async (event) => {
    event.preventDefault();
    setWorking(true);
    setError("");
    setMessage("");
    try {
      await API.post("/auth/2fa/disable", { code });
      setEnabled(false);
      setCode("");
      setMessage("Two-factor authentication is disabled.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to disable two-factor authentication.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading-row">
        <div>
          <p className="employees-eyebrow">ACCOUNT SECURITY</p>
          <h1>Security settings</h1>
          <p>Protect sign-ins with an authenticator app.</p>
        </div>
      </div>

      <section className="workspace-form">
        <div className="form-section-heading">
          <div className="form-heading-icon"><ShieldCheck size={20} /></div>
          <div>
            <h2>Authenticator app</h2>
            <p>
              {loading
                ? "Checking status..."
                : enabled
                  ? "Two-factor authentication is enabled."
                  : "Two-factor authentication is not enabled."}
            </p>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}
        {message && <p role="status">{message}</p>}

        {!loading && !enabled && !setup && (
          <button type="button" className="primary-action" onClick={beginSetup} disabled={working}>
            <LockKeyhole size={16} />
            {working ? "Preparing..." : "Set up authenticator"}
          </button>
        )}

        {!loading && !enabled && setup && (
          <form onSubmit={enable}>
            <ol>
              <li>In your authenticator app, add a new account using the setup key below.</li>
              <li>Select time-based (TOTP) codes with 6 digits.</li>
              <li>Enter the current 6-digit code to confirm setup.</li>
            </ol>
            <p><strong>Setup key:</strong> <code>{setup.secret}</code></p>
            <p>Keep this key private. Anyone with it can generate your sign-in codes.</p>
            <label>Authenticator code
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                required
              />
            </label>
            <div className="form-actions">
              <button type="button" className="secondary-button" onClick={() => setSetup(null)}>
                Cancel setup
              </button>
              <button type="submit" className="primary-action" disabled={working}>
                {working ? "Verifying..." : "Enable 2FA"}
              </button>
            </div>
          </form>
        )}

        {!loading && enabled && (
          <form onSubmit={disable}>
            <p>To disable 2FA, verify with a current code from your authenticator app.</p>
            <label>Authenticator code
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                required
              />
            </label>
            <div className="form-actions">
              <button type="submit" className="danger-button" disabled={working}>
                {working ? "Verifying..." : "Disable 2FA"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
