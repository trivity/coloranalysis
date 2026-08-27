import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

const fmt = (d) => (d ? new Date(d).toLocaleDateString() : "—");

export default function Users({ me, onImpersonate }) {
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");

  const can = (k) => !!me?.role?.permissions?.[k];

  const load = useCallback(async (q = "") => {
    setError("");
    try {
      const data = await api.get(`/users${q ? `?search=${encodeURIComponent(q)}` : ""}`);
      setRows(data.users);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn, msg) => {
    setError("");
    setNotice("");
    try {
      const r = await fn();
      if (msg) setNotice(typeof msg === "function" ? msg(r) : msg);
      await load(search);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="panel-head">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(search);
          }}
          style={{ display: "flex", gap: 8, flex: 1 }}
        >
          <input className="search" placeholder="Search by email or name…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="a-btn">Search</button>
        </form>
        {can("manage_users") && (
          <button className="a-btn primary" onClick={() => setCreating(true)}>
            + Add user
          </button>
        )}
      </div>

      {error && <div className="err">{error}</div>}
      {notice && <div className="panel" style={{ borderColor: "#cfe8d8", background: "#f2fbf6" }}>{notice}</div>}

      <div className="panel" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Status</th>
                <th>Email verified</th>
                <th>MFA</th>
                <th>Last login</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && (
                <tr><td colSpan={7} className="muted" style={{ padding: 24 }}>Loading…</td></tr>
              )}
              {rows && rows.length === 0 && (
                <tr><td colSpan={7} className="muted" style={{ padding: 24 }}>No users found.</td></tr>
              )}
              {rows?.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name || "—"}</div>
                    <div className="muted mono">{u.email}</div>
                    {u.adminRoleId && <span className="tag" style={{ marginTop: 4, display: "inline-block" }}>staff</span>}
                  </td>
                  <td><span className={`status ${u.status}`}>{u.status}</span></td>
                  <td>{u.emailVerifiedAt ? <span className="status active">verified</span> : <span className="muted">no</span>}</td>
                  <td>{u.mfaRequired ? <span className="tag">required</span> : <span className="muted">—</span>}</td>
                  <td className="muted">{fmt(u.lastLoginAt)}</td>
                  <td className="muted">{fmt(u.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      {can("edit_data") && u.status !== "suspended" && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/users/${u.id}/suspend`), "User suspended.")}>Suspend</button>
                      )}
                      {can("edit_data") && u.status === "suspended" && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/users/${u.id}/reactivate`), "User reactivated.")}>Reactivate</button>
                      )}
                      {can("edit_data") && !u.emailVerifiedAt && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/users/${u.id}/verify-email`), "Email verified.")}>Verify email</button>
                      )}
                      {can("manage_users") && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/users/${u.id}/reset-password`), (r) => `Reset link token: ${r.resetToken} (${r.note})`)}>Reset pw</button>
                      )}
                      {can("manage_users") && (
                        <button className="a-btn sm" onClick={() => act(() => api.post(`/users/${u.id}/force-logout`), "Sessions revoked.")}>Force logout</button>
                      )}
                      {can("use_impersonation") && (
                        <button className="a-btn sm" onClick={async () => {
                          const reason = window.prompt("Reason for impersonation (logged):", "Troubleshooting");
                          if (reason === null) return;
                          try {
                            const r = await api.post(`/users/${u.id}/impersonate`, { reason });
                            onImpersonate(r);
                          } catch (e) { setError(e.message); }
                        }}>Impersonate</button>
                      )}
                      {can("delete_records") && (
                        <button className="a-btn sm danger" onClick={() => {
                          if (window.confirm("Soft-delete this user? They can be recovered during the retention window.")) act(() => api.del(`/users/${u.id}`), "User soft-deleted.");
                        }}>Delete</button>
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
        <CreateUser
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setNotice("User created.");
            load(search);
          }}
        />
      )}
    </div>
  );
}

function CreateUser({ onClose, onCreated }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await api.post("/users", { email, name, password: password || undefined });
      onCreated();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Add user</h3>
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <label>Temp password (optional)</label>
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="text" placeholder="Leave blank for invite-only" />
        {error && <div className="err">{error}</div>}
        <div className="modal-actions">
          <button className="a-btn" onClick={onClose}>Cancel</button>
          <button className="a-btn primary" disabled={busy || !email} onClick={submit}>{busy ? "Creating…" : "Create"}</button>
        </div>
      </div>
    </div>
  );
}
