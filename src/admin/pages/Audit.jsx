import { useEffect, useState } from "react";
import { api } from "../api.js";

const dt = (d) => (d ? new Date(d).toLocaleString() : "—");

export default function Audit() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/audit").then((d) => setRows(d.events)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="err">{error}</div>;

  return (
    <div>
      <div className="desc" style={{ marginBottom: 16 }}>Immutable record of admin actions</div>
      <div className="panel" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="a-table">
            <thead>
              <tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th><th>IP</th></tr>
            </thead>
            <tbody>
              {rows === null && <tr><td colSpan={6} className="muted" style={{ padding: 24 }}>Loading…</td></tr>}
              {rows && rows.length === 0 && <tr><td colSpan={6} className="muted" style={{ padding: 24 }}>No audit events yet.</td></tr>}
              {rows?.map((e) => (
                <tr key={e.id}>
                  <td className="muted">{dt(e.createdAt)}</td>
                  <td className="mono">{e.actorEmail || "system"}</td>
                  <td><span className="tag">{e.action}</span></td>
                  <td className="muted mono">{e.targetType ? `${e.targetType}:${(e.targetId || "").slice(0, 8)}` : "—"}</td>
                  <td className="muted mono" style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {e.metadata && Object.keys(e.metadata).length ? JSON.stringify(e.metadata) : "—"}
                  </td>
                  <td className="muted mono">{e.ip || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
