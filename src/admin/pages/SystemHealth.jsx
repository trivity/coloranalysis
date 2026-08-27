import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function SystemHealth() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/overview").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="err">{error}</div>;
  if (!data) return <div className="loading-dots">Checking systems…</div>;

  const live = [
    { label: "Application", up: data.system.app === "up", sub: "Serving requests" },
    { label: "Database", up: data.system.database === "connected", sub: "Neon Postgres" },
    { label: "Active sessions", up: true, sub: `${data.metrics.activeSessions} live` },
  ];
  const pending = [
    "API response time", "Error rate", "Background jobs", "Queue health", "Storage usage",
    "Email delivery", "SMS delivery", "Third-party services", "Webhook failures", "Recent deployments",
  ];

  return (
    <div>
      <div className="panel">
        <h2>Live status</h2>
        <div className="desc">Checked {new Date(data.system.checkedAt).toLocaleTimeString()}</div>
        <div className="health-grid">
          {live.map((h) => (
            <div className="health" key={h.label}>
              <div><span className={`h-dot ${h.up ? "up" : "na"}`} />{h.label}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{h.sub}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2>Awaiting instrumentation</h2>
        <div className="desc">These light up once monitoring / observability integrations are connected</div>
        <div className="health-grid">
          {pending.map((p) => (
            <div className="health" key={p}>
              <div><span className="h-dot na" />{p}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>Not connected</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
