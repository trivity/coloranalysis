import { gcaColors, BOARD_SLOTS } from "../data/gcaPalettes.js";

// A GCA-style draping board: the client's face masked into a vertical oval,
// surrounded by each drape color (the color reads like a drape at the neckline).
// Columns = palettes being compared; rows = hue families. Face pixels are never
// altered — only clipped to an ellipse.
export default function DrapeBoard({ photoUrl, palettes, slots, title, caption }) {
  const rows = slots || [...BOARD_SLOTS.board1, ...BOARD_SLOTS.board2];
  const cols = palettes.filter((p) => gcaColors(p).length);

  return (
    <div className="card">
      <div className="section-title">{title || "Virtual draping"}</div>
      {caption && <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14 }}>{caption}</p>}

      <div style={{ display: "grid", gridTemplateColumns: `72px repeat(${cols.length}, 1fr)`, gap: 8 }}>
        <div />
        {cols.map((name) => (
          <div key={name} style={{ textAlign: "center", fontSize: 12, fontWeight: 600 }}>{name}</div>
        ))}
        {rows.map((slot) => (
          <Row key={slot} slot={slot} cols={cols} photoUrl={photoUrl} />
        ))}
      </div>
    </div>
  );
}

function Row({ slot, cols, photoUrl }) {
  return (
    <>
      <div style={{ fontSize: 10, color: "var(--muted)", alignSelf: "center" }}>slot {slot}</div>
      {cols.map((name) => (
        <Tile key={name + slot} color={gcaColors(name)[slot]} photoUrl={photoUrl} />
      ))}
    </>
  );
}

function Tile({ color, photoUrl }) {
  return (
    <div style={{ background: color, borderRadius: 8, aspectRatio: "3 / 4", overflow: "hidden", position: "relative" }}>
      {photoUrl && (
        <img
          src={photoUrl}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            clipPath: "ellipse(42% 46% at 50% 48%)",
            WebkitClipPath: "ellipse(42% 46% at 50% 48%)",
          }}
        />
      )}
    </div>
  );
}
