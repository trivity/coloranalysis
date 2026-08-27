import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Roles() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/roles").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="err">{error}</div>;
  if (!data) return <div className="loading-dots">Loading roles…</div>;

  const catalog = data.permissionCatalog;

  return (
    <div>
      <div className="desc" style={{ marginBottom: 16 }}>
        System roles and their permissions. Custom roles can be added in a later iteration.
      </div>
      {data.roles.map((r) => (
        <div className="panel" key={r.id}>
          <div className="panel-head">
            <h2>
              {r.name} {r.isSystem && <span className="tag">system</span>}
            </h2>
            <span className="muted mono">{r.slug}</span>
          </div>
          <div className="perm-grid">
            {catalog.map((p) => {
              const on = r.permissions?.[p.key] === true;
              return (
                <div className={`perm ${on ? "on" : "off"}`} key={p.key}>
                  <span className="yn">{on ? "✓" : "○"}</span>
                  {p.label}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
