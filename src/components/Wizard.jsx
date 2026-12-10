import { useCallback, useRef, useState } from "react";
import { prepareImage } from "../lib/imagePrep.js";
import { useT } from "../lib/i18n.jsx";
import CameraCapture from "./CameraCapture.jsx";

// GCA requires 4 photo sets + hair/contacts notes.
const STEPS = [
  {
    key: "face", kind: "single", required: true,
    label: "Photo 1 — Face (required)",
    title: "Face in natural daylight",
    desc: "Face a window between 11am–1pm, 12–24\" away, other lights off. Hold a bright white paper just below your chin.",
    tips: [
      "No makeup, lashes, glasses, tinted contacts, jewelry or tanner.",
      "Clean dry hair pulled fully back (bun/ponytail), bangs too.",
      "White top; camera at eye level, straight on, not portrait mode, no filter.",
      "Chin-to-crown, evenly lit, no shadows or reflections.",
    ],
  },
  {
    key: "roots", kind: "single", required: true,
    label: "Photo 2 — Hair roots (required)",
    title: "Natural hair at the roots",
    desc: "Shows your true, undyed color — the single most important hair reference.",
    tips: [
      "Face the window; tip your head down so the crown faces the light.",
      "Camera ~4\" from the top of your head; pull hair taut to expose roots.",
      "Clean, dry, product-free hair.",
    ],
  },
  {
    key: "eyes", kind: "multi", max: 2, required: false,
    label: "Photo 3 — Eyes (recommended)",
    title: "Close-up of each eye",
    desc: "Both eyes, so iris color and patterning read clearly.",
    tips: [
      "Back camera, 2–2.5× zoom, flash ON, ~4\" from the eye, in a mirror.",
      "Focus on the iris (not the lashes); look into the lens.",
      "Add one photo per eye — they can differ.",
    ],
  },
  {
    key: "historical", kind: "multi", max: 4, required: false,
    label: "Photo 4 — Historical (optional)",
    title: "Photos through the years",
    desc: "A few photos from teens to now show how your coloring has changed. Natural hair color + natural light are best.",
    tips: ["Note which have natural hair color.", "If it's a group photo, say which person is you.", "Up to 4."],
  },
  {
    key: "details", kind: "questions", required: true,
    label: "A few details",
    title: "About your hair and eyes",
    desc: "These change the result, so they matter.",
  },
];

export default function Wizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({ face: null, roots: null, eyes: [], historical: [] });
  const [details, setDetails] = useState({ naturalHair: "", dyed: "no", dyedWhen: "", contacts: "no" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const inputRef = useRef(null);
  const { t } = useT();

  const cur = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const handleFile = useCallback(
    async (file) => {
      setError("");
      setBusy(true);
      try {
        const prepared = await prepareImage(file);
        setData((prev) => {
          if (cur.kind === "single") return { ...prev, [cur.key]: prepared };
          const arr = [...(prev[cur.key] || [])];
          if (arr.length < (cur.max || 4)) arr.push(prepared);
          return { ...prev, [cur.key]: arr };
        });
      } catch (e) {
        setError(e.message || "Could not use that image.");
      } finally {
        setBusy(false);
      }
    },
    [cur]
  );

  const onInput = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((f) => handleFile(f));
    e.target.value = "";
  };

  const removeMulti = (i) =>
    setData((prev) => ({ ...prev, [cur.key]: prev[cur.key].filter((_, idx) => idx !== i) }));

  const canAdvance =
    cur.kind === "questions" ? true : !cur.required || (cur.kind === "single" ? !!data[cur.key] : data[cur.key].length > 0);

  const next = () => {
    setError("");
    if (!isLast) return setStep((s) => s + 1);
    // Compile images (face, roots, eyes, historical) + notes.
    const images = [data.face, data.roots, ...data.eyes, ...data.historical].filter(Boolean);
    if (!images.length) return setError("Please add at least a face photo.");
    const notes = [
      `Natural hair color: ${details.naturalHair || "not provided"}.`,
      details.dyed === "yes" ? `Hair is currently colored (last colored: ${details.dyedWhen || "unknown"}) — lower hair-color confidence; rely on roots/historical.` : "Hair is natural (not dyed).",
      details.contacts === "yes" ? "Wears color/tinted contacts — do not rely on eye color for undertone." : "No color contacts.",
    ].join(" ");
    onComplete(images, notes);
  };
  const back = () => { setError(""); setStep((s) => Math.max(0, s - 1)); };

  const singleImg = cur.kind === "single" ? data[cur.key] : null;

  return (
    <div className="card">
      <div className="stepper">
        {STEPS.map((_, i) => (
          <div key={i} className={`dot ${i === step ? "active" : ""} ${i < step ? "done" : ""}`} />
        ))}
      </div>

      <div className="step-label">{cur.label}</div>
      <div className="step-title">{cur.title}</div>
      <div className="step-desc">{cur.desc}</div>
      {cur.tips && (
        <ul className="tips">{cur.tips.map((tp) => <li key={tp}>{tp}</li>)}</ul>
      )}

      {cur.kind === "single" && (
        singleImg ? (
          <div className="preview">
            <img src={singleImg.previewUrl} alt="Preview" />
            <button className="replace" onClick={() => inputRef.current?.click()}>Replace</button>
          </div>
        ) : (
          <Dropzone busy={busy} onClick={() => inputRef.current?.click()} onFile={handleFile} />
        )
      )}

      {cur.kind === "multi" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            {(data[cur.key] || []).map((img, i) => (
              <div key={i} className="thumb" style={{ width: 72, height: 90, borderRadius: 8, overflow: "hidden", position: "relative", border: "1px solid var(--border)" }}>
                <img src={img.previewUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <button onClick={() => removeMulti(i)} style={{ position: "absolute", top: 2, right: 2, background: "rgba(0,0,0,.6)", color: "#fff", border: "none", borderRadius: 6, fontSize: 11, cursor: "pointer", padding: "1px 5px" }}>×</button>
              </div>
            ))}
            {(data[cur.key] || []).length < (cur.max || 4) && (
              <button className="dropzone" style={{ width: 72, height: 90, padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => inputRef.current?.click()} disabled={busy}>+</button>
            )}
          </div>
        </>
      )}

      {cur.kind === "questions" && (
        <div style={{ display: "grid", gap: 12 }}>
          <label>
            <div className="step-label">Natural hair color</div>
            <input className="search" style={{ maxWidth: "100%" }} value={details.naturalHair} onChange={(e) => setDetails({ ...details, naturalHair: e.target.value })} placeholder="e.g. medium ash brown" />
          </label>
          <label>
            <div className="step-label">Is your hair currently colored?</div>
            <select className="search" style={{ maxWidth: "100%" }} value={details.dyed} onChange={(e) => setDetails({ ...details, dyed: e.target.value })}>
              <option value="no">No — natural</option>
              <option value="yes">Yes — colored</option>
            </select>
          </label>
          {details.dyed === "yes" && (
            <label>
              <div className="step-label">How long ago did you color it?</div>
              <input className="search" style={{ maxWidth: "100%" }} value={details.dyedWhen} onChange={(e) => setDetails({ ...details, dyedWhen: e.target.value })} placeholder="e.g. 6 weeks ago" />
            </label>
          )}
          <label>
            <div className="step-label">Do you wear color/tinted contacts?</div>
            <select className="search" style={{ maxWidth: "100%" }} value={details.contacts} onChange={(e) => setDetails({ ...details, contacts: e.target.value })}>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </label>
        </div>
      )}

      {cur.kind !== "questions" && (
        <div style={{ textAlign: "center" }}>
          <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setShowCamera(true)} disabled={busy}>📷 Use camera</button>
        </div>
      )}

      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" multiple={cur.kind === "multi"} style={{ display: "none" }} onChange={onInput} />

      {error && <div className="error">{error}</div>}

      {showCamera && (
        <CameraCapture onClose={() => setShowCamera(false)} onCapture={(file) => { setShowCamera(false); handleFile(file); }} />
      )}

      <div className="row" style={{ marginTop: 18 }}>
        {step > 0 && <button className="btn ghost" onClick={back} disabled={busy}>{t("wizard.back")}</button>}
        <div className="spacer" />
        {!cur.required && !isLast && <button className="btn ghost" onClick={next} disabled={busy}>Skip</button>}
        <button className="btn primary" onClick={next} disabled={busy || !canAdvance}>{isLast ? t("wizard.analyze") : t("wizard.next")}</button>
      </div>

      <p className="notice">
        Your photos are analyzed in the moment and never stored. Virtual analysis is a well-informed starting point — in-person draping with a trained GCA analyst is the gold standard.
      </p>
    </div>
  );
}

function Dropzone({ busy, onClick, onFile }) {
  const [drag, setDrag] = useState(false);
  return (
    <div
      className={`dropzone ${drag ? "drag" : ""}`}
      onClick={onClick}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) onFile(f); }}
    >
      {busy ? "Preparing image…" : <><strong>Tap to upload</strong> or drag a photo here<br />JPEG, PNG, or WebP</>}
    </div>
  );
}
