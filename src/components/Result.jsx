import { useEffect, useState } from "react";
import { PALETTES, PALETTE_COLORS, SISTER_PALETTES } from "../data/palettes.js";
import { gcaColors } from "../data/gcaPalettes.js";
import { analyses } from "../lib/appClient.js";
import { generatePdf } from "../lib/pdfReport.js";
import { useT } from "../lib/i18n.jsx";
import Capsule from "./Capsule.jsx";
import DrapeBoard from "./DrapeBoard.jsx";
import FinalWheel from "./FinalWheel.jsx";

export default function Result({ data, onRestart, photoUrl, sharedView, onSecondOpinion, secondBusy }) {
  const { result, demo } = data;
  const name = result.finalPalette;
  const p = PALETTES[name];
  const swatch = PALETTE_COLORS[name] || "#888";
  const sisters = SISTER_PALETTES[name] || [];
  const { t } = useT();

  const [shareUrl, setShareUrl] = useState(data.shareUrl || "");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (sharedView || demo || shareUrl) return;
    analyses
      .save({ result, provider: data.provider, secondOpinions: data.secondOpinions })
      .then((r) => setShareUrl(`${window.location.origin}/r/${r.shareId}`))
      .catch(() => {});
  }, [sharedView, demo, result, data.provider, data.secondOpinions, shareUrl]);

  const share = async () => {
    if (!shareUrl) return;
    try {
      if (navigator.share) await navigator.share({ title: `My palette: ${name}`, url: shareUrl });
      else {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* cancelled */
    }
  };

  const compareCols = [name, result.runnerUp?.palette, result.top3?.find((x) => x.palette !== name && x.palette !== result.runnerUp?.palette)?.palette]
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i);

  const metals = result.metalsBest?.length ? result.metalsBest : p.metals ? [p.metals.best] : [];

  return (
    <div>
      {demo && (
        <div className="demo-banner">
          <strong>Demo mode.</strong> No AI provider configured — this is a sample result. Configure a provider key in the admin to run a real analysis.
        </div>
      )}

      <div className="card">
        <div className="result-hero">
          <div className="swatch" style={{ background: swatch }} />
          <div>
            <h2>{name}</h2>
            <div className="cat">{p.category} — {p.description}</div>
          </div>
        </div>

        <div className="badges">
          <span className="badge"><span className="k">Undertone</span> {result.undertone}</span>
          <span className="badge"><span className="k">Value</span> {result.value}</span>
          <span className="badge"><span className="k">Chroma</span> {result.chroma}</span>
          <span className="badge"><span className="k">Contrast</span> {result.contrast}</span>
          <span className={`badge conf-${result.confidence}`}><span className="k">Confidence</span> {result.confidence}</span>
        </div>

        <div className="row" style={{ marginTop: 4 }}>
          <button className="btn primary" onClick={() => generatePdf(result, { shareUrl })}>{t("result.pdf")}</button>
          {!sharedView && (
            <button className="btn ghost" onClick={share} disabled={!shareUrl}>{copied ? "Link copied!" : t("result.share")}</button>
          )}
          {onSecondOpinion && !data.secondOpinions && !demo && (
            <button className="btn ghost" onClick={onSecondOpinion} disabled={secondBusy}>{secondBusy ? "Consulting…" : t("result.second")}</button>
          )}
          <div className="spacer" />
        </div>
        {shareUrl && !sharedView && <p className="notice" style={{ marginTop: 8 }}>Shareable link: <a href={shareUrl}>{shareUrl}</a></p>}

        {result.reasoning && (
          <>
            <div className="section-title" style={{ marginTop: 16 }}>Why this palette</div>
            <p className="kv">{result.reasoning}</p>
          </>
        )}
      </div>

      <FinalWheel photoUrl={photoUrl} paletteName={name} />

      {compareCols.length > 1 && (
        <DrapeBoard
          photoUrl={photoUrl}
          palettes={compareCols}
          title="Virtual draping — your palette vs the runners-up"
          caption="Your face masked into an oval and draped in each palette's colors, row by hue family. Look for even, glowing skin and eyes as the focal point."
        />
      )}

      {result.path && result.path.length > 0 && (
        <div className="card">
          <div className="section-title">How we got here</div>
          <div style={{ display: "grid", gap: 10 }}>
            {result.path.map((s, i) => (
              <div key={i} style={{ borderLeft: "3px solid var(--accent)", paddingLeft: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{s.step}: {s.comparison} → <span style={{ color: "var(--accent)" }}>{s.winner}</span></div>
                {s.observations && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{s.observations}</div>}
              </div>
            ))}
          </div>
          {result.runnerUp && (
            <p className="kv" style={{ marginTop: 14 }}>
              <span className="k">Runner-up:</span> <strong>{result.runnerUp.palette}</strong> — {result.runnerUp.why}
            </p>
          )}
        </div>
      )}

      {Array.isArray(data.secondOpinions) && data.secondOpinions.length > 0 && (
        <SecondOpinion opinions={data.secondOpinions} primary={name} />
      )}

      <Capsule paletteName={name} />

      <div className="card">
        <div className="section-title">What the analysis saw</div>
        <div className="kv">
          <div><span className="k">Skin:</span>{result.characteristics.skin || "—"}</div>
          <div><span className="k">Hair:</span>{result.characteristics.hair || "—"}</div>
          <div><span className="k">Eyes:</span>{result.characteristics.eyes || "—"}</div>
          <div><span className="k">Contrast:</span>{result.characteristics.contrast || "—"}</div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Makeup guidance</div>
        <div className="kv">
          <div><span className="k">Foundation:</span>{p.makeup.foundation}</div>
          <div><span className="k">Bronzer / contour:</span>{p.makeup.bronzer}</div>
          <div><span className="k">Mascara / liner:</span>{p.makeup.mascara}</div>
          <div><span className="k">Lip &amp; blush:</span>{p.makeup.lipBlush}</div>
        </div>
        <div className="divider" />
        <div className="section-title">Best metals</div>
        <p className="kv"><strong>{metals.join(" · ")}</strong></p>
        <div className="divider" />
        <div className="section-title">Colors to avoid near the face</div>
        <p className="kv">{result.colorsToAvoid || p.makeup.avoid}</p>
        <div className="divider" />
        <div className="section-title">Hair color advice</div>
        <div className="kv">
          <div><span className="k">Recommended:</span>{p.hairAdvice.color}</div>
          <div><span className="k">Levels:</span>{p.hairAdvice.levels}</div>
          <div><span className="k">Avoid:</span>{p.hairAdvice.avoid}</div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">Your 24 colors</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 5 }}>
          {gcaColors(name).map((c, i) => (
            <div key={i} title={`slot ${i} · ${c}`} style={{ aspectRatio: "1", borderRadius: 5, background: c, border: "1px solid rgba(0,0,0,.06)" }} />
          ))}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Confidence</div>
        <p className="kv"><strong style={{ textTransform: "capitalize" }}>{result.confidence}</strong>
          {result.confidenceLimited ? ` — ${result.confidenceLimited}` : ""}
        </p>
        {result.confidence !== "high" && (
          <p className="notice" style={{ marginTop: 6 }}>
            For a definitive read, confirm in person with a trained GCA analyst. Better daylight photos, no makeup, and natural (undyed) hair would raise confidence.
          </p>
        )}
      </div>

      {sisters.length > 0 && (
        <div className="card">
          <div className="section-title">Sister / sub-palettes</div>
          <div className="chips">
            {sisters.map((s) => (
              <span key={s} className="chip"><span className="dot" style={{ background: PALETTE_COLORS[s] || "#888" }} />{s}</span>
            ))}
          </div>
        </div>
      )}

      {onRestart && (
        <div className="row">
          <div className="spacer" />
          <button className="btn primary" onClick={onRestart}>{t("result.again")}</button>
        </div>
      )}

      <p className="notice">
        Personal color analysis is nuanced. This result is a well-informed starting point — for a definitive read, in-person draping with a trained GCA analyst remains the gold standard.
      </p>
    </div>
  );
}

function SecondOpinion({ opinions, primary }) {
  const agree = opinions.filter((o) => o.finalPalette === primary).length;
  const rate = Math.round((agree / opinions.length) * 100);
  return (
    <div className="card">
      <div className="section-title">Second opinion — {rate}% agreement</div>
      <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 12 }}>Independent verdicts from each configured AI provider.</p>
      <div className="top3">
        {opinions.map((o, i) => (
          <div key={i} className={`cand ${o.finalPalette === primary ? "win" : ""}`}>
            <div className="rank">{o.provider}</div>
            <div>
              <div className="name">{o.finalPalette || o.error || "—"}</div>
              {o.confidence && <div className="why">confidence: {o.confidence}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
