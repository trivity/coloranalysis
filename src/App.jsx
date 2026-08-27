import { useEffect, useState } from "react";
import Wizard from "./components/Wizard.jsx";
import Result from "./components/Result.jsx";
import { analyzePhotos } from "./lib/apiClient.js";
import "./styles.css";

export default function App() {
  const [phase, setPhase] = useState("wizard"); // wizard | loading | result | error
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [purchased, setPurchased] = useState(false);

  // Redeem a completed Stripe checkout when returning via ?purchase=<session_id>.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("purchase");
    if (!sessionId) return;
    (async () => {
      try {
        const res = await fetch(`/api/checkout?session_id=${encodeURIComponent(sessionId)}`);
        const d = await res.json();
        if (d.paid && d.accessToken) {
          sessionStorage.setItem("ca_access_token", d.accessToken);
          setPurchased(true);
        }
      } catch {
        /* ignore */
      } finally {
        window.history.replaceState({}, "", "/scan");
      }
    })();
  }, []);

  const runAnalysis = async (images) => {
    setPhase("loading");
    setError("");
    try {
      const out = await analyzePhotos(images);
      setData(out);
      setPhase("result");
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
      setPhase("error");
    }
  };

  const restart = () => {
    setData(null);
    setError("");
    setPhase("wizard");
  };

  return (
    <div className="app">
      <div className="brand">
        <h1>22 Palettes</h1>
        <span className="kicker">AI Color Analysis</span>
      </div>
      <p className="tagline">
        Upload a few honest photos and discover your palette within the Global
        Color Analysis™ 22 Palette System.
      </p>

      {purchased && (
        <div className="card" style={{ borderColor: "#cfe3d0", background: "#f2f9f3" }}>
          <strong>Purchase confirmed.</strong> Thank you — your Complete Color Analysis is unlocked. Upload your photos below.
        </div>
      )}

      {phase === "wizard" && <Wizard onComplete={runAnalysis} />}

      {phase === "loading" && (
        <div className="card loading">
          <div className="spinner" />
          <div className="step-title">Reading your colors…</div>
          <p className="step-desc" style={{ marginBottom: 0 }}>
            Assessing undertone, value, chroma, and contrast across your photos.
          </p>
        </div>
      )}

      {phase === "result" && data && <Result data={data} onRestart={restart} />}

      {phase === "error" && (
        <div className="card">
          <div className="step-title">We hit a snag</div>
          <p className="error" style={{ marginTop: 8 }}>
            {error}
          </p>
          <div className="row">
            <div className="spacer" />
            <button className="btn primary" onClick={restart}>
              Try again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
