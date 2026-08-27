import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

export default function Settings({ me }) {
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState("");
  const canEdit = !!me?.role?.permissions?.change_settings;

  const load = useCallback(async () => {
    setError("");
    try {
      const d = await api.get("/settings/ai");
      setProviders(d.providers);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="err">{error}</div>;
  if (!providers) return <div className="loading-dots">Loading settings…</div>;

  return (
    <div>
      <div className="desc" style={{ marginBottom: 16 }}>
        Configure the AI provider that powers the color analysis. Set a key, choose a model, and activate one provider.
        API keys are encrypted at rest and never shown again after saving.
      </div>
      {providers.map((p) => (
        <ProviderCard key={p.provider} p={p} canEdit={canEdit} onSaved={load} />
      ))}
    </div>
  );
}

function ProviderCard({ p, canEdit, onSaved }) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(p.model || "");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");

  const save = async (activate) => {
    setErr(""); setMsg(""); setBusy("save");
    try {
      await api.post("/settings/ai", {
        provider: p.provider,
        apiKey: apiKey || undefined,
        model: model || undefined,
        isActive: activate === undefined ? undefined : activate,
      });
      setApiKey("");
      setMsg(activate ? "Saved & activated." : "Saved.");
      onSaved();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy("");
    }
  };

  const test = async () => {
    setErr(""); setMsg(""); setBusy("test");
    try {
      const r = await api.post("/settings/ai/test", { provider: p.provider, apiKey: apiKey || undefined, model: model || undefined });
      setMsg(r.message || "Key works.");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>
          {p.label}{" "}
          {p.isActive && <span className="status active">active</span>}
          {!p.vision && <span className="tag" style={{ marginLeft: 8 }}>text-only</span>}
        </h2>
        <span className="muted mono">{p.provider}</span>
      </div>
      {p.note && <div className="desc" style={{ color: "var(--a-warn)" }}>{p.note}</div>}

      <label style={{ fontSize: 12, color: "var(--a-muted)", display: "block", marginBottom: 5 }}>
        API key {p.hasKey && <span className="muted">— saved ({p.keyMask}); enter a new value to replace</span>}
      </label>
      <input
        className="search"
        style={{ maxWidth: "100%", fontFamily: "ui-monospace, monospace" }}
        type="password"
        placeholder={p.hasKey ? "•••••••• (leave blank to keep)" : "Paste API key"}
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        disabled={!canEdit}
        autoComplete="off"
      />

      <label style={{ fontSize: 12, color: "var(--a-muted)", display: "block", margin: "12px 0 5px" }}>
        Model <span className="muted">(default: {p.defaultModel})</span>
      </label>
      <input
        className="search"
        placeholder={p.defaultModel}
        value={model}
        onChange={(e) => setModel(e.target.value)}
        disabled={!canEdit}
      />

      {err && <div className="err">{err}</div>}
      {msg && <div className="muted" style={{ color: "var(--a-good)", fontSize: 13, marginTop: 8 }}>{msg}</div>}

      {canEdit && (
        <div className="row-actions" style={{ marginTop: 16 }}>
          <button className="a-btn" disabled={busy} onClick={() => save(undefined)}>{busy === "save" ? "Saving…" : "Save"}</button>
          <button className="a-btn" disabled={busy} onClick={test}>{busy === "test" ? "Testing…" : "Test key"}</button>
          {!p.isActive && <button className="a-btn primary" disabled={busy} onClick={() => save(true)}>Save & activate</button>}
        </div>
      )}
    </div>
  );
}
