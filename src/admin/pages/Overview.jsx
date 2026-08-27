import { useEffect, useState } from "react";
import { api } from "../api.js";

const money = (cents) => `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function Overview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/overview").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="err">{error}</div>;
  if (!data) return <div className="loading-dots">Loading metrics…</div>;

  const m = data.metrics;
  const p = data.pending;

  return (
    <div>
      <div className="metric-grid">
        <Metric label="Total users" value={m.totalUsers} />
        <Metric label="Active users (30d)" value={m.activeUsers} />
        <Metric label="New users this month" value={m.newUsersThisMonth} />
        <Metric label="Organizations" value={m.totalOrganizations} />
        <Metric label="Active subscriptions" value={m.activeSubscriptions} />
        <Metric label="Trial accounts" value={m.trialAccounts} />
        <Metric label="Active sessions" value={m.activeSessions} />
        <Metric label="Failed logins (30d)" value={m.failedLogins30d} />
        <Metric label="MRR" value={p.monthlyRecurringRevenue ? null : money(m.mrrCents)} pendingNote="Connect Stripe" />
        <Metric label="ARR" value={p.monthlyRecurringRevenue ? null : money(m.arrCents)} pendingNote="Connect Stripe" />
        <Metric label="Conversion rate" value={p.conversionRate ? null : "—"} pendingNote="Needs billing history" />
        <Metric label="Churn rate" value={p.churnRate ? null : "—"} pendingNote="Needs billing history" />
        <Metric label="Failed payments" value={p.failedPayments ? null : m.failedPayments} pendingNote="Connect Stripe" />
        <Metric label="Open support issues" value={p.openSupportIssues ? null : m.openIssues} pendingNote="Needs ticketing" />
      </div>

      <div className="charts">
        <div className="panel">
          <h2>User growth</h2>
          <div className="desc">New signups per month (last 6 months)</div>
          <BarChart data={data.charts.userGrowth} valueKey="value" empty="No signups in range yet." />
        </div>
        <div className="panel">
          <h2>Logins & activity</h2>
          <div className="desc">Successful vs failed sign-ins per day (14 days)</div>
          <StackChart data={data.charts.loginActivity} empty="No login events yet." />
        </div>
        <div className="panel">
          <h2>New subscriptions vs cancellations</h2>
          <div className="desc">Requires billing data</div>
          <div className="empty-chart">Connect Stripe to populate</div>
        </div>
        <div className="panel">
          <h2>Most-used features · Usage by plan</h2>
          <div className="desc">Requires product usage events</div>
          <div className="empty-chart">Instrument usage events to populate</div>
        </div>
      </div>

      <div className="panel">
        <h2>System health</h2>
        <div className="desc">Live status</div>
        <div className="health-grid">
          <Health label="Application" up />
          <Health label="Database" up sub="Neon Postgres" />
          <Health label="Checked" up sub={new Date(data.system.checkedAt).toLocaleTimeString()} />
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, pendingNote }) {
  const pending = value === null || value === undefined;
  return (
    <div className={`metric ${pending ? "pending" : ""}`}>
      <div className="label">{label}</div>
      {pending ? (
        <div className="value"><span className="pill">{pendingNote || "No data"}</span></div>
      ) : (
        <div className="value">{typeof value === "number" ? value.toLocaleString() : value}</div>
      )}
    </div>
  );
}

function Health({ label, up, sub }) {
  return (
    <div className="health">
      <div><span className={`h-dot ${up ? "up" : "na"}`} />{label}</div>
      {sub && <div className="sub muted" style={{ fontSize: 12, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

function BarChart({ data, valueKey, empty }) {
  if (!data || !data.length) return <div className="empty-chart">{empty}</div>;
  const max = Math.max(...data.map((d) => d[valueKey]), 1);
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div className="bar-col" key={i}>
          <div className="bar" style={{ height: `${(d[valueKey] / max) * 100}%` }} title={d[valueKey]} />
          <div className="bl">{d.label?.slice(5) || d.label}</div>
        </div>
      ))}
    </div>
  );
}

function StackChart({ data, empty }) {
  if (!data || !data.length) return <div className="empty-chart">{empty}</div>;
  const max = Math.max(...data.map((d) => d.ok + d.fail), 1);
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div className="bar-col" key={i}>
          <div style={{ width: "70%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }}>
            <div className="bar alt" style={{ height: `${(d.fail / max) * 100}%` }} title={`${d.fail} failed`} />
            <div className="bar" style={{ height: `${(d.ok / max) * 100}%`, borderRadius: 0 }} title={`${d.ok} ok`} />
          </div>
          <div className="bl">{d.label?.slice(8)}</div>
        </div>
      ))}
    </div>
  );
}
