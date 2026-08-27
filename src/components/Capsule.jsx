import { swatchesFor } from "../lib/paletteSwatches.js";

// Build a few outfit combos from the palette: a neutral base, a secondary, and
// an accent "pop" — the backbone of a capsule wardrobe.
function combos(sw) {
  const n = sw.neutrals;
  const a = sw.accents;
  return [
    { name: "Everyday", parts: [n[1], n[0], a[0]], note: "Neutral base + signature accent" },
    { name: "Evening", parts: [n[2], a[2], a[4]], note: "Deep neutral with a rich pop" },
    { name: "Fresh / daytime", parts: [n[0], a[1], a[3]], note: "Light and airy layering" },
    { name: "Statement", parts: [a[0], n[2], a[4]], note: "Lead with color, ground with neutral" },
  ];
}

export default function Capsule({ paletteName }) {
  const sw = swatchesFor(paletteName);
  const outfits = combos(sw);
  return (
    <div className="card">
      <div className="section-title">Capsule wardrobe</div>
      <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>
        Mix-and-match color combos built from your palette — a foundation you can shop to.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px,1fr))", gap: 14 }}>
        {outfits.map((o) => (
          <div key={o.name} style={{ border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ display: "flex", height: 90 }}>
              {o.parts.map((p, i) => (
                <div key={i} style={{ flex: i === 0 ? 2 : 1, background: p.hex }} title={p.label} />
              ))}
            </div>
            <div style={{ padding: "10px 12px" }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{o.name}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{o.note}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
