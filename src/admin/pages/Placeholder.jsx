export default function Placeholder({ title, need }) {
  return (
    <div className="panel" style={{ textAlign: "center", padding: "48px 24px" }}>
      <h2 style={{ fontSize: 18, marginBottom: 8 }}>{title}</h2>
      <p className="muted" style={{ maxWidth: 460, margin: "0 auto 4px" }}>
        This section is scaffolded and ready to wire up.
      </p>
      <p className="muted" style={{ fontSize: 13 }}>
        Blocked on: <span className="tag">{need || "data source"}</span>
      </p>
    </div>
  );
}
