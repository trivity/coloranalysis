import { useEffect, useState } from "react";
import { api } from "../api.js";

const dt = (d) => (d ? new Date(d).toLocaleString() : "—");

export default function Security() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/security").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="err">{error}</div>;
  if (!data) return <div className="loading-dots">Loading security data…</div>;

  return (
    <div>
      <div className="panel">
        <h2>Active sessions</h2>
        <div className="desc">Live, non-revoked admin sessions</div>
        <div className="table-wrap">
          <table className="a-table">
            <thead><tr><th>User</th><th>IP</th><th>Device</th><th>Started</th><th>Expires</th></tr></thead>
            <tbody>
              {data.activeSessions.length === 0 && <tr><td colSpan={5} className="muted">None.</td></tr>}
              {data.activeSessions.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.userEmail}</td>
                  <td className="mono muted">{s.ip || "—"}</td>
                  <td className="muted" style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.userAgent || "—"}</td>
                  <td className="muted">{dt(s.createdAt)}</td>
                  <td className="muted">{dt(s.expiresAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Login history & failed attempts</h2>
        <div className="desc">Most recent sign-in events</div>
        <div className="table-wrap">
          <table className="a-table">
            <thead><tr><th>Email</th><th>Result</th><th>IP</th><th>When</th></tr></thead>
            <tbody>
              {data.recentLogins.length === 0 && <tr><td colSpan={4} className="muted">None.</td></tr>}
              {data.recentLogins.map((l) => (
                <tr key={l.id}>
                  <td className="mono">{l.email}</td>
                  <td>{l.success ? <span className="status active">success</span> : <span className="status suspended">failed</span>}</td>
                  <td className="mono muted">{l.ip || "—"}</td>
                  <td className="muted">{dt(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Impersonation history</h2>
        <div className="desc">Every impersonation is logged and identified</div>
        <div className="table-wrap">
          <table className="a-table">
            <thead><tr><th>Admin</th><th>Target</th><th>Reason</th><th>Started</th><th>Ended</th></tr></thead>
            <tbody>
              {data.impersonations.length === 0 && <tr><td colSpan={5} className="muted">No impersonation sessions.</td></tr>}
              {data.impersonations.map((i) => (
                <tr key={i.id}>
                  <td className="mono">{i.adminEmail}</td>
                  <td className="mono">{i.targetEmail}</td>
                  <td className="muted">{i.reason || "—"}</td>
                  <td className="muted">{dt(i.startedAt)}</td>
                  <td className="muted">{i.endedAt ? dt(i.endedAt) : <span className="tag">active</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
