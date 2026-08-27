import { useCallback, useEffect, useState } from "react";
import { Routes, Route, NavLink, Navigate, useLocation } from "react-router-dom";
import { api } from "./api.js";
import Login from "./Login.jsx";
import Overview from "./pages/Overview.jsx";
import Users from "./pages/Users.jsx";
import Organizations from "./pages/Organizations.jsx";
import Roles from "./pages/Roles.jsx";
import Security from "./pages/Security.jsx";
import Audit from "./pages/Audit.jsx";
import SystemHealth from "./pages/SystemHealth.jsx";
import Settings from "./pages/Settings.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import "./admin.css";

// Full admin navigation. `live` sections are wired to real data now; the rest
// are scaffolded and light up as their data sources / integrations come online.
export const NAV = [
  { path: "overview", label: "Overview", live: true },
  { path: "users", label: "Users", live: true },
  { path: "organizations", label: "Organizations", live: true },
  { path: "roles", label: "Roles & Permissions", live: true },
  { path: "subscriptions", label: "Subscriptions", need: "Stripe billing" },
  { path: "billing", label: "Billing", need: "Stripe billing" },
  { path: "usage", label: "Product Usage", need: "usage events" },
  { path: "customer-success", label: "Customer Success", need: "health scoring" },
  { path: "support", label: "Support", need: "ticketing" },
  { path: "content", label: "Content / Records", need: "domain records" },
  { path: "communications", label: "Communications", need: "messaging integration" },
  { path: "automations", label: "Automations", need: "workflow engine" },
  { path: "integrations", label: "Integrations", need: "OAuth / API keys" },
  { path: "reports", label: "Reports", need: "exports" },
  { path: "security", label: "Security", live: true },
  { path: "audit", label: "Audit Logs", live: true },
  { path: "system-health", label: "System Health", live: true },
  { path: "feature-flags", label: "Feature Flags", need: "Edge Config flags" },
  { path: "settings", label: "Settings", live: true },
];

export default function AdminApp() {
  const [state, setState] = useState("loading"); // loading | auth | anon
  const [me, setMe] = useState(null);
  const [impersonation, setImpersonation] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get("/auth/me");
      setMe(data);
      setState("auth");
    } catch {
      setState("anon");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (state === "loading") return <div className="admin-root"><div className="loading-dots">Loading console…</div></div>;
  if (state === "anon") return <div className="admin-root"><Login onSuccess={load} /></div>;

  return (
    <div className="admin-root">
      <div className="admin-shell">
        <Sidebar />
        <div className="admin-main">
          {impersonation && (
            <div className="imp-banner">
              {impersonation.banner}{" "}
              <button className="a-btn sm" style={{ marginLeft: 10 }} onClick={() => setImpersonation(null)}>
                Stop
              </button>
            </div>
          )}
          <Header me={me} onLogout={load} />
          <div className="admin-content">
            <Routes>
              <Route index element={<Navigate to="/admin/overview" replace />} />
              <Route path="overview" element={<Overview />} />
              <Route path="users" element={<Users me={me} onImpersonate={setImpersonation} />} />
              <Route path="organizations" element={<Organizations me={me} />} />
              <Route path="roles" element={<Roles />} />
              <Route path="security" element={<Security />} />
              <Route path="audit" element={<Audit />} />
              <Route path="system-health" element={<SystemHealth />} />
              <Route path="settings" element={<Settings me={me} />} />
              {NAV.filter((n) => !n.live).map((n) => (
                <Route key={n.path} path={n.path} element={<Placeholder title={n.label} need={n.need} />} />
              ))}
              <Route path="*" element={<Navigate to="/admin/overview" replace />} />
            </Routes>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="admin-side">
      <div className="logo">
        <span className="dot" /> Admin Console
      </div>
      <nav className="admin-nav">
        {NAV.map((n) => (
          <NavLink key={n.path} to={`/admin/${n.path}`} className={({ isActive }) => (isActive ? "active" : "")}>
            <span>{n.label}</span>
            {!n.live && <span className="soon">soon</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

function Header({ me, onLogout }) {
  const loc = useLocation();
  const seg = loc.pathname.split("/").filter(Boolean).pop() || "overview";
  const label = NAV.find((n) => n.path === seg)?.label || "Overview";
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      onLogout();
    }
  };
  return (
    <div className="admin-top">
      <h1>{label}</h1>
      <div className="who">
        <span>
          {me?.user?.email} · <span className="tag">{me?.role?.name || "—"}</span>
        </span>
        <button className="a-btn sm" onClick={logout}>
          Sign out
        </button>
      </div>
    </div>
  );
}
