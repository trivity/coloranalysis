import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Wizard from "./components/Wizard.jsx";
import Result from "./components/Result.jsx";
import { analyzePhotos, analyzePhotosStream, secondOpinion } from "./lib/apiClient.js";
import { useT } from "./lib/i18n.jsx";
import AccountBar from "./components/AccountBar.jsx";
import "./styles.css";

export default function App() {
  const [phase, setPhase] = useState("wizard"); // wizard | loading | result | error
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [purchased, setPurchased] = useState(false);
  const [reasoning, setReasoning] = useState("");
  const [images, setImages] = useState([]);
  const [notes, setNotes] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [secondBusy, setSecondBusy] = useState(false);
  const { t } = useT();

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

  const runAnalysis = async (imgs, analysisNotes = "") => {
    setPhase("loading");
    setError("");
    setReasoning("");
    setImages(imgs);
    setNotes(analysisNotes);
    setPhotoUrl(imgs[0]?.previewUrl || "");
    try {
      const out = await analyzePhotosStream(imgs, (chunk) => setReasoning((p) => p + chunk), analysisNotes);
      setData(out);
      setPhase("result");
    } catch {
      // Fall back to the non-streaming endpoint.
      try {
        const out = await analyzePhotos(imgs, analysisNotes);
        setData(out);
        setPhase("result");
      } catch (e2) {
        setError(e2.message || "Something went wrong. Please try again.");
        setPhase("error");
      }
    }
  };

  const getSecondOpinion = async () => {
    if (!images.length) return;
    setSecondBusy(true);
    try {
      const r = await secondOpinion(images, notes);
      setData((prev) => ({ ...prev, secondOpinions: r.opinions || [] }));
    } catch {
      /* silent */
    } finally {
      setSecondBusy(false);
    }
  };

  const restart = () => {
    setData(null);
    setError("");
    setReasoning("");
    setImages([]);
    setNotes("");
    setPhotoUrl("");
    setPhase("wizard");
  };

  return (
    <div className="app">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Link to="/" className="brand" style={{ textDecoration: "none" }}>
          <h1>22 Palettes</h1>
        </Link>
        <AccountBar />
      </div>
      <p className="tagline">
        Upload a few honest photos and discover your palette within the Global Color Analysis™ 22 Palette System.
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
          {reasoning ? (
            <p style={{ fontSize: 14, color: "var(--muted)", textAlign: "left", lineHeight: 1.6, marginTop: 12, whiteSpace: "pre-wrap" }}>
              {reasoning}
              <span className="cursor">▍</span>
            </p>
          ) : (
            <p className="step-desc" style={{ marginBottom: 0 }}>
              Assessing undertone, value, chroma, and contrast across your photos.
            </p>
          )}
        </div>
      )}

      {phase === "result" && data && (
        <Result
          data={data}
          onRestart={restart}
          photoUrl={photoUrl}
          onSecondOpinion={getSecondOpinion}
          secondBusy={secondBusy}
        />
      )}

      {phase === "error" && (
        <div className="card">
          <div className="step-title">We hit a snag</div>
          <p className="error" style={{ marginTop: 8 }}>{error}</p>
          <div className="row">
            <div className="spacer" />
            <button className="btn primary" onClick={restart}>Try again</button>
          </div>
        </div>
      )}
    </div>
  );
}
