import { gcaColors } from "../data/gcaPalettes.js";

// Final reveal: the client's oval surrounded by the full 24-color wheel of the
// result palette (like the palette pages of the GCA workbook).
export default function FinalWheel({ photoUrl, paletteName }) {
  const colors = gcaColors(paletteName);
  if (!colors.length) return null;

  const n = colors.length;
  const stops = colors
    .map((c, i) => `${c} ${(i / n) * 360}deg ${((i + 1) / n) * 360}deg`)
    .join(", ");
  const ring = `conic-gradient(${stops})`;

  return (
    <div className="card" style={{ textAlign: "center" }}>
      <div className="section-title" style={{ textAlign: "left" }}>Your palette</div>
      <div style={{ position: "relative", width: 300, maxWidth: "100%", aspectRatio: "1", margin: "10px auto 6px" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: ring }} />
        <div style={{ position: "absolute", inset: "22%", borderRadius: "50%", background: "var(--bg, #faf7f2)" }} />
        <div
          style={{
            position: "absolute",
            inset: "25%",
            borderRadius: "50%",
            overflow: "hidden",
            background: "var(--highlight, #f5efe6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {photoUrl ? (
            <img src={photoUrl} alt="You" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <span style={{ fontSize: 30 }}>🎨</span>
          )}
        </div>
      </div>
      <p style={{ fontSize: 13, color: "var(--muted)" }}>The 24 colors of {paletteName}, around you.</p>
    </div>
  );
}
