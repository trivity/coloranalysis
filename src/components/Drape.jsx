import { useState } from "react";
import { swatchesFor } from "../lib/paletteSwatches.js";

// Colors that typically fight the palette (opposite temperature, muddied) — the
// "before" side of the drape so the flattering set is obvious by contrast.
const CLASH = ["#8a8f5a", "#b6a36b", "#9a6b53", "#6e6f74", "#a98fa0", "#7c8a6a"];

export default function Drape({ paletteName, photoUrl }) {
  const [on, setOn] = useState(true);
  const sw = swatchesFor(paletteName);
  const colors = on ? sw.all.map((s) => s.hex) : CLASH;

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div>
          <div className="section-title">Virtual drape</div>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>See your colors next to you — toggle to feel the difference.</p>
        </div>
        <button className="btn ghost" onClick={() => setOn((v) => !v)}>
          {on ? "Show clashing colors" : "Show my colors"}
        </button>
      </div>

      <div style={{ display: "flex", gap: 16, alignItems: "stretch", flexWrap: "wrap" }}>
        <div style={{ flex: "0 0 160px", borderRadius: 12, overflow: "hidden", border: "1px solid var(--border)", minHeight: 200, background: "var(--highlight)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {photoUrl ? (
            <img src={photoUrl} alt="You" style={{ width: "100%", height: "100%", objectFit: "cover", maxHeight: 260 }} />
          ) : (
            <span style={{ fontSize: 40 }}>🧑</span>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 200, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(70px,1fr))", gap: 8, transition: "opacity .2s" }}>
          {colors.map((c, i) => (
            <div key={i} style={{ aspectRatio: "1", borderRadius: 10, background: c, border: "1px solid rgba(0,0,0,0.06)" }} />
          ))}
        </div>
      </div>
      <p style={{ fontSize: 12, color: on ? "var(--good, #4a8c5c)" : "var(--bad, #a85c5c)", marginTop: 12 }}>
        {on ? "These harmonize with your natural coloring — skin looks brighter, eyes pop." : "These wash you out — skin looks dull, shadows deepen."}
      </p>
    </div>
  );
}
