import { useEffect, useRef, useState } from "react";

// Live camera with real-time lighting/framing hints. Captures a still frame
// and hands back a File for the normal image pipeline.
export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const sampleRef = useRef(null);
  const streamRef = useRef(null);
  const [hint, setHint] = useState({ level: "wait", text: "Starting camera…" });
  const [err, setErr] = useState("");

  useEffect(() => {
    let raf, cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 1280, height: 720 }, audio: false });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        loop();
      } catch (e) {
        setErr(e.name === "NotAllowedError" ? "Camera permission denied. Allow access or upload a photo instead." : "Could not open the camera. Upload a photo instead.");
      }
    })();

    function loop() {
      const v = videoRef.current, c = sampleRef.current;
      if (v && c && v.videoWidth) {
        const ctx = c.getContext("2d");
        const w = c.width, h = c.height;
        ctx.drawImage(v, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const lum = (i) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        let sum = 0, edge = 0;
        for (let yy = 0; yy < h; yy++) {
          for (let xx = 0; xx < w; xx++) {
            const i = (yy * w + xx) * 4;
            const l = lum(i);
            sum += l;
            if (xx < w - 1) edge += Math.abs(l - lum(i + 4));
            if (yy < h - 1) edge += Math.abs(l - lum(i + w * 4));
          }
        }
        const avg = sum / (w * h);
        const sharp = edge / (w * h); // ~<5 blurry, >8 crisp
        if (avg < 55) setHint({ level: "bad", text: "Too dark — face a window or add light" });
        else if (avg > 205) setHint({ level: "bad", text: "Too bright / blown out — soften the light" });
        else if (sharp < 5) setHint({ level: "bad", text: "Looks soft — clean the lens and hold steady" });
        else setHint({ level: "good", text: "Lighting & focus look good — hold still and capture" });
      }
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        onCapture(new File([blob], "capture.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9
    );
  };

  return (
    <div className="modal-back" onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "var(--card)", borderRadius: 16, padding: 18, width: 460, maxWidth: "100%" }}>
        <div className="step-title" style={{ fontSize: 18, marginBottom: 10 }}>Camera</div>
        {err ? (
          <p className="error">{err}</p>
        ) : (
          <>
            <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", background: "#000" }}>
              <video ref={videoRef} playsInline muted style={{ width: "100%", display: "block", transform: "scaleX(-1)" }} />
              <div style={{ position: "absolute", inset: 0, border: "2px dashed rgba(255,255,255,.4)", borderRadius: 12, margin: 24, pointerEvents: "none" }} />
            </div>
            <div style={{ marginTop: 10, fontSize: 13.5, fontWeight: 600, color: hint.level === "good" ? "var(--good, #4a8c5c)" : hint.level === "bad" ? "var(--bad, #a85c5c)" : "var(--muted)" }}>
              {hint.text}
            </div>
          </>
        )}
        <canvas ref={sampleRef} width={64} height={48} style={{ display: "none" }} />
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <div className="spacer" />
          <button className="btn primary" onClick={capture} disabled={!!err || hint.level === "wait"}>Capture</button>
        </div>
      </div>
    </div>
  );
}
