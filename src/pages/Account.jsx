import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { account } from "../lib/appClient.js";
import { PALETTE_COLORS } from "../data/palettes.js";
import "../styles.css";

export default function Account() {
  const [user, setUser] = useState(undefined);
  const [history, setHistory] = useState([]);

  const load = () =>
    account
      .me()
      .then((d) => {
        setUser(d.user);
        return account.history().then((h) => setHistory(h.analyses)).catch(() => {});
      })
      .catch(() => setUser(null));

  useEffect(() => {
    load();
  }, []);

  const logout = async () => {
    await account.logout().catch(() => {});
    setUser(null);
    setHistory([]);
  };

  return (
    <div className="app">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link to="/" className="brand" style={{ textDecoration: "none" }}><h1>22 Palettes</h1></Link>
        <Link to="/scan" className="btn ghost">New analysis</Link>
      </div>

      {user === undefined && <div className="card">Loading…</div>}

      {user === null && <AuthForm onDone={load} />}

      {user && (
        <>
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="step-title" style={{ fontSize: 18 }}>{user.name || "Welcome back"}</div>
                <div className="muted" style={{ fontSize: 13 }}>{user.email}</div>
              </div>
              <button className="btn ghost" onClick={logout}>Sign out</button>
            </div>
          </div>

          <div className="card">
            <div className="section-title">Your analyses</div>
            {history.length === 0 ? (
              <p className="muted" style={{ fontSize: 14 }}>
                No saved analyses yet. <Link to="/scan">Run your first →</Link>
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {history.map((h) => (
                  <Link key={h.shareId} to={`/r/${h.shareId}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", border: "1px solid var(--border)", borderRadius: 10 }}>
                      <span style={{ width: 26, height: 26, borderRadius: "50%", background: PALETTE_COLORS[h.finalPalette] || "#888" }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{h.finalPalette}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {new Date(h.createdAt).toLocaleDateString()} · confidence {h.confidence}{h.provider ? ` · ${h.provider}` : ""}
                        </div>
                      </div>
                      <span className="muted">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function AuthForm({ onDone }) {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signup") await account.signup({ email, password, name });
      else await account.login({ email, password });
      await onDone();
      nav("/account");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} style={{ maxWidth: 420, margin: "0 auto" }}>
      <div className="step-title" style={{ fontSize: 20 }}>{mode === "signup" ? "Create account" : "Sign in"}</div>
      <p className="step-desc">Save your analyses and revisit them anytime.</p>
      {mode === "signup" && (
        <>
          <label className="step-label">Name</label>
          <input className="search" style={{ maxWidth: "100%", marginBottom: 12 }} value={name} onChange={(e) => setName(e.target.value)} />
        </>
      )}
      <label className="step-label">Email</label>
      <input className="search" style={{ maxWidth: "100%", marginBottom: 12 }} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label className="step-label">Password</label>
      <input className="search" style={{ maxWidth: "100%" }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <div className="error">{error}</div>}
      <div className="row" style={{ marginTop: 16 }}>
        <button type="button" className="btn ghost" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Need an account?" : "Have an account?"}
        </button>
        <div className="spacer" />
        <button className="btn primary" disabled={busy || !email || !password}>
          {busy ? "…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
      </div>
    </form>
  );
}
