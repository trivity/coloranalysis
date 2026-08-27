import { useCallback, useRef, useState } from "react";
import { prepareImage } from "../lib/imagePrep.js";
import { useT } from "../lib/i18n.jsx";
import CameraCapture from "./CameraCapture.jsx";

// Guided capture steps. First two required, third optional.
const STEPS = [
  {
    label: "Photo 1 of 3 — required",
    title: "Face in natural daylight",
    desc: "The most important shot. Your true undertone only shows in honest light.",
    tips: [
      "Face a window during the day — indirect daylight is best.",
      "No filters, no beauty mode, no heavy editing.",
      "Bare or minimal makeup so your skin reads true.",
      "Look straight at the camera, neutral expression.",
    ],
    required: true,
  },
  {
    label: "Photo 2 of 3 — required",
    title: "Hair pulled back",
    desc: "Forehead and hairline visible so hair color and level read clearly.",
    tips: [
      "Same natural light as the first photo.",
      "Pull hair back or tuck it behind your ears.",
      "Show your natural, undyed hair if possible.",
    ],
    required: true,
  },
  {
    label: "Photo 3 of 3 — optional",
    title: "Close-up of eyes (optional)",
    desc: "A clear eye shot sharpens the read on iris pattern and eye clarity. Skip if you like.",
    tips: [
      "Get close enough to see the iris detail.",
      "Natural light, eyes open, looking at the lens.",
    ],
    required: false,
  },
];

export default function Wizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [images, setImages] = useState([null, null, null]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const inputRef = useRef(null);
  const { t } = useT();

  const current = STEPS[step];
  const currentImage = images[step];

  const handleFile = useCallback(
    async (file) => {
      setError("");
      setBusy(true);
      try {
        const prepared = await prepareImage(file);
        setImages((prev) => {
          const next = [...prev];
          next[step] = prepared;
          return next;
        });
      } catch (e) {
        setError(e.message || "Could not use that image.");
      } finally {
        setBusy(false);
      }
    },
    [step]
  );

  const onInputChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleFile(file);
    e.target.value = "";
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const canAdvance = !current.required || !!currentImage;
  const isLast = step === STEPS.length - 1;

  const next = () => {
    setError("");
    if (isLast) {
      const chosen = images.filter(Boolean);
      onComplete(chosen);
    } else {
      setStep((s) => s + 1);
    }
  };
  const back = () => {
    setError("");
    setStep((s) => Math.max(0, s - 1));
  };

  return (
    <div className="card">
      <div className="stepper">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`dot ${i === step ? "active" : ""} ${i < step ? "done" : ""}`}
          />
        ))}
      </div>

      <div className="step-label">{current.label}</div>
      <div className="step-title">{current.title}</div>
      <div className="step-desc">{current.desc}</div>

      <ul className="tips">
        {current.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      {currentImage ? (
        <div className="preview">
          <img src={currentImage.previewUrl} alt="Your upload preview" />
          <button className="replace" onClick={() => inputRef.current?.click()}>
            Replace
          </button>
        </div>
      ) : (
        <div
          className={`dropzone ${drag ? "drag" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
        >
          {busy ? (
            "Preparing image…"
          ) : (
            <>
              <strong>Tap to upload</strong> or drag a photo here
              <br />
              JPEG, PNG, or WebP
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        style={{ display: "none" }}
        onChange={onInputChange}
      />

      {!currentImage && (
        <div style={{ textAlign: "center", margintop: 10 }}>
          <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setShowCamera(true)} disabled={busy}>
            📷 Use camera
          </button>
        </div>
      )}

      {error && <div className="error">{error}</div>}

      {showCamera && (
        <CameraCapture
          onClose={() => setShowCamera(false)}
          onCapture={(file) => {
            setShowCamera(false);
            handleFile(file);
          }}
        />
      )}

      <div className="thumbs">
        {images.map((img, i) => (
          <div key={i} className={`thumb ${img ? "" : "empty"}`}>
            {img ? <img src={img.previewUrl} alt={`Photo ${i + 1}`} /> : i + 1}
          </div>
        ))}
      </div>

      <div className="row">
        {step > 0 && (
          <button className="btn ghost" onClick={back} disabled={busy}>
            {t("wizard.back")}
          </button>
        )}
        <div className="spacer" />
        {!current.required && !currentImage && !isLast && (
          <button className="btn ghost" onClick={next} disabled={busy}>
            Skip
          </button>
        )}
        <button className="btn primary" onClick={next} disabled={busy || !canAdvance}>
          {isLast ? t("wizard.analyze") : t("wizard.next")}
        </button>
      </div>

      <p className="notice">
        Your photos are analyzed in the moment and never stored. This is a
        well-informed starting point — in-person draping remains the gold standard.
      </p>
    </div>
  );
}
