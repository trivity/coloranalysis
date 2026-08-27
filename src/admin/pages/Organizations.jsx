import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

const fmt = (d) => (d ? new Date(d).toLocaleDateString() : "—");

export default function Organizations({ me }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const can = (k) => !!me?.role?.permissions?.[k];

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api.get("/organizations");
      setRows(data.organizations);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn) => {
    setError("");
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="panel-head">
        <div className="desc" style={{ margin: 0 }}>Multi-tenant client accounts</div>
        {can("edit_data") && (
          <button className="a-btn primary" onClick={() => setCreating(true)}>+ New organization</button>
        )}
      </div>
      {error && <div className="err">{error}</div>}

      <div className="panel" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>Organization</th>
                <th>Status</th>
                <th>Plan</th>
                <th>Members</th>
                <th>Seats</th>
                <th>Custom domain</th>
                <th>Renewal</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && <tr><td colSpan={8} className="muted" style={{ padding: 24 }}>Loading…</td></tr>}
              {rows && rows.length === 0 && <tr><td colSpan={8} className="muted" style={{ padding: 24 }}>No organizations yet.</td></tr>}
              {rows?.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.name}</div>
                    <div className="muted mono">{o.slug}</div>
                  </td>
                  <td><span className={`status ${o.status}`}>{o.status}</span></td>
                  <td><span className="tag">{o.plan}</span></td>
                  <td>{o.members}</td>
                  <td className="muted">{o.seatsLimit}</td>
                  <td className="muted mono">{o.customDomain || "—"}</td>
                  <td className="muted">{fmt(o.renewalAt)}</td>
                  <td>
                    <div className="row-actions">
                      {can("edit_data") && o.status !== "suspended" && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/organizations/${o.id}/suspend`))}>Suspend</button>
                      )}
                      {can("edit_data") && o.status === "suspended" && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/organizations/${o.id}/reactivate`))}>Reactivate</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {creating && (
        <CreateOrg onClose={() => setCreating(false)} onCreated={() => { setCreating(false); load(); }} />
      )}
    </div>
  );
}

function CreateOrg({ onClose, onCreated }) {
  const [name, setName] = useState("");
  const [plan, setPlan] = useState("free");
  const [status, setStatus] = useState("active");
  const [seatsLimit, setSeatsLimit] = useState(5);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await api.post("/organizations", { name, plan, status, seatsLimit: Number(seatsLimit) });
      onCreated();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>New organization</h3>
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <label>Plan</label>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="free">Free</option>
          <option value="starter">Starter</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>
        <label>Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="trial">Trial</option>
          <option value="suspended">Suspended</option>
        </select>
        <label>Seat limit</label>
        <input type="number" min="1" value={seatsLimit} onChange={(e) => setSeatsLimit(e.target.value)} />
        {error && <div className="err">{error}</div>}
        <div className="modal-actions">
          <button className="a-btn" onClick={onClose}>Cancel</button>
          <button className="a-btn primary" disabled={busy || !name} onClick={submit}>{busy ? "Creating…" : "Create"}</button>
        </div>
      </div>
    </div>
  );
}
