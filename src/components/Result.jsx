import { PALETTES, PALETTE_COLORS, SISTER_PALETTES } from "../data/palettes.js";

export default function Result({ data, onRestart }) {
  const { result, demo } = data;
  const name = result.finalPalette;
  const p = PALETTES[name];
  const swatch = PALETTE_COLORS[name] || "#888";
  const sisters = SISTER_PALETTES[name] || [];

  return (
    <div>
      {demo && (
        <div className="demo-banner">
          <strong>Demo mode.</strong> No API key is configured, so this is a sample
          result — not a real read of your photos. Set <code>ANTHROPIC_API_KEY</code>{" "}
          to enable live analysis.
        </div>
      )}

      <div className="card">
        <div className="result-hero">
          <div className="swatch" style={{ background: swatch }} />
          <div>
            <h2>{name}</h2>
            <div className="cat">
              {p.category} — {p.description}
            </div>
          </div>
        </div>

        <div className="badges">
          <span className="badge">
            <span className="k">Undertone</span> {result.undertone}
          </span>
          <span className="badge">
            <span className="k">Value</span> {result.value}
          </span>
          <span className="badge">
            <span className="k">Chroma</span> {result.chroma}
          </span>
          <span className="badge">
            <span className="k">Contrast</span> {result.contrast}
          </span>
          <span className={`badge conf-${result.confidence}`}>
            <span className="k">Confidence</span> {result.confidence}
          </span>
        </div>

        {result.reasoning && (
          <>
            <div className="section-title">Why this palette</div>
            <p className="kv">{result.reasoning}</p>
          </>
        )}
      </div>

      <div className="card">
        <div className="section-title">What the analysis saw</div>
        <div className="kv">
          <div>
            <span className="k">Skin:</span>
            {result.characteristics.skin || "—"}
          </div>
          <div>
            <span className="k">Hair:</span>
            {result.characteristics.hair || "—"}
          </div>
          <div>
            <span className="k">Eyes:</span>
            {result.characteristics.eyes || "—"}
          </div>
          <div>
            <span className="k">Contrast:</span>
            {result.characteristics.contrast || "—"}
          </div>
        </div>
      </div>

      {result.top3 && result.top3.length > 0 && (
        <div className="card">
          <div className="section-title">Top candidates</div>
          <div className="top3">
            {result.top3.map((c, i) => (
              <div key={c.palette + i} className={`cand ${c.palette === name ? "win" : ""}`}>
                <div className="rank">#{i + 1}</div>
                <div className="dot-wrap">
                  <div className="name">{c.palette}</div>
                  {c.why && <div className="why">{c.why}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="section-title">Makeup guidance</div>
        <div className="kv">
          <div>
            <span className="k">Foundation:</span>
            {p.makeup.foundation}
          </div>
          <div>
            <span className="k">Bronzer / contour:</span>
            {p.makeup.bronzer}
          </div>
          <div>
            <span className="k">Mascara / liner:</span>
            {p.makeup.mascara}
          </div>
          <div>
            <span className="k">Lip &amp; blush:</span>
            {p.makeup.lipBlush}
          </div>
          <div>
            <span className="k">Avoid:</span>
            {p.makeup.avoid}
          </div>
        </div>

        <div className="divider" />
        <div className="section-title">Metals</div>
        <p className="kv">
          Best: <strong>{p.metals.best}</strong>
          {p.metals.good.length > 0 && <> &nbsp;|&nbsp; Also good: {p.metals.good.join(", ")}</>}
        </p>

        <div className="divider" />
        <div className="section-title">Hair color advice</div>
        <div className="kv">
          <div>
            <span className="k">Recommended:</span>
            {p.hairAdvice.color}
          </div>
          <div>
            <span className="k">Levels:</span>
            {p.hairAdvice.levels}
          </div>
          <div>
            <span className="k">Avoid:</span>
            {p.hairAdvice.avoid}
          </div>
        </div>
      </div>

      {sisters.length > 0 && (
        <div className="card">
          <div className="section-title">Sister / sub-palettes</div>
          <div className="chips">
            {sisters.map((s) => (
              <span key={s} className="chip">
                <span className="dot" style={{ background: PALETTE_COLORS[s] || "#888" }} />
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="row">
        <div className="spacer" />
        <button className="btn primary" onClick={onRestart}>
          Analyze again
        </button>
      </div>

      <p className="notice">
        Personal color analysis is nuanced. This result is a well-informed starting
        point — for a definitive read, in-person draping remains the gold standard.
      </p>
    </div>
  );
}
