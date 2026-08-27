import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { account } from "../lib/appClient.js";

export default function AccountBar() {
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => {
    account.me().then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <span />;
  return (
    <div style={{ fontSize: 13, color: "var(--muted)", display: "flex", gap: 10, alignItems: "center" }}>
      {user ? (
        <Link to="/account" style={{ color: "var(--accent)" }}>My account</Link>
      ) : (
        <Link to="/account" style={{ color: "var(--accent)" }}>Sign in</Link>
      )}
    </div>
  );
}
