import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { analyses } from "../lib/appClient.js";
import Result from "../components/Result.jsx";
import "../styles.css";

export default function Share() {
  const { shareId } = useParams();
  const [data, setData] = useState(undefined);

  useEffect(() => {
    analyses
      .get(shareId)
      .then((d) => setData({ result: d.result, provider: d.provider, secondOpinions: d.secondOpinions, demo: false }))
      .catch(() => setData(null));
  }, [shareId]);

  return (
    <div className="app">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link to="/" className="brand" style={{ textDecoration: "none" }}><h1>22 Palettes</h1></Link>
        <Link to="/scan" className="btn primary">Analyze my colors</Link>
      </div>
      <p className="tagline">A shared color analysis result.</p>

      {data === undefined && <div className="card">Loading…</div>}
      {data === null && (
        <div className="card">
          <div className="step-title">Not found</div>
          <p className="muted">This analysis link is invalid or was removed.</p>
        </div>
      )}
      {data && <Result data={data} sharedView />}
    </div>
  );
}
