import { useState } from "react";
import { Link } from "react-router-dom";
import { PALETTES, PALETTE_COLORS } from "../data/palettes.js";
import { useT, LANGUAGES } from "../lib/i18n.jsx";
import "./landing.css";

const STEPS = [
  { n: 1, h: "Upload a few honest photos", p: "Face in natural daylight, hair pulled back, an optional eye close-up. A quick guided wizard walks you through it." },
  { n: 2, h: "AI reads your undertone", p: "Our analyst examines skin undertone, hair level, eye clarity, and contrast against the 22-palette methodology." },
  { n: 3, h: "Get your palette + guidance", p: "Your season, the four color dimensions, plus makeup, metals, and hair advice tailored to you." },
];

const FEATURES = [
  { ic: "🎨", h: "The full 22-palette system", p: "Not just 4 seasons — 4 classics, 6 tonals, and 12 blended palettes for a precise read." },
  { ic: "💄", h: "Makeup that actually suits you", p: "Foundation, bronzer, mascara, lip and blush guidance matched to your undertone." },
  { ic: "💍", h: "Metals & hair color", p: "Know whether gold, silver, or rose gold flatters you — and which hair levels to reach for." },
  { ic: "🔒", h: "Private by design", p: "Photos are analyzed in the moment and never stored. Your images stay yours." },
  { ic: "⚡", h: "Instant results", p: "No booking a consultant. Your palette and full guidance appear in seconds." },
  { ic: "🧭", h: "Honest confidence", p: "We show our reasoning and top candidates — a well-informed starting point, transparently." },
];

const PALETTE_NAMES = Object.keys(PALETTES);

export default function Landing() {
  const [buying, setBuying] = useState(false);
  const [buyNote, setBuyNote] = useState("");
  const { t, lang, setLang } = useT();

  const buy = async () => {
    setBuyNote("");
    setBuying(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.configured === false) {
        setBuyNote("Checkout is being connected — please check back shortly.");
      } else {
        setBuyNote(data.error || "Could not start checkout.");
      }
    } catch {
      setBuyNote("Could not reach checkout. Please try again.");
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className="lp">
      <div className="wrap">
        <nav className="lp-nav">
          <div className="brand">22 Palettes</div>
          <div className="links">
            <a href="#how">{t("nav.how")}</a>
            <a href="#palettes">{t("nav.palettes")}</a>
            <a href="#pricing">{t("nav.pricing")}</a>
            <Link to="/account">{t("nav.account")}</Link>
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              style={{ border: "1px solid var(--border)", borderRadius: 20, padding: "6px 10px", background: "var(--card)", color: "var(--ink)", font: "inherit", fontSize: 13 }}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <Link className="lp-btn primary" to="/scan">{t("nav.start")}</Link>
          </div>
        </nav>
      </div>

      <header className="lp-hero">
        <div className="wrap">
          <div className="eyebrow">{t("hero.eyebrow")}</div>
          <h1>{t("hero.title")} <span className="em">{t("hero.title.em")}</span></h1>
          <p className="sub">{t("hero.sub")}</p>
          <div className="cta">
            <Link className="lp-btn primary big" to="/scan">{t("hero.cta")}</Link>
            <a className="lp-btn ghost big" href="#pricing">{t("hero.cta2")}</a>
          </div>
          <div className="note">{t("hero.note")}</div>
          <div className="lp-strip">
            {PALETTE_NAMES.slice(0, 12).map((n) => (
              <span key={n} style={{ background: PALETTE_COLORS[n] }} />
            ))}
          </div>
        </div>
      </header>

      <section className="lp-section alt" id="how">
        <div className="wrap">
          <h2>{t("how.title")}</h2>
          <p className="lead">{t("how.lead")}</p>
          <div className="steps">
            {STEPS.map((s) => (
              <div className="step" key={s.n}>
                <div className="n">{s.n}</div>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section">
        <div className="wrap">
          <h2>What you get</h2>
          <p className="lead">A complete, personalized color profile — not a vague guess.</p>
          <div className="features">
            {FEATURES.map((f) => (
              <div className="feature" key={f.h}>
                <div className="ic">{f.ic}</div>
                <h3>{f.h}</h3>
                <p>{f.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section alt" id="palettes">
        <div className="wrap">
          <h2>All 22 palettes</h2>
          <p className="lead">From Classic Winter to Soft Autumn — a precise read, not just four seasons.</p>
          <div className="palettes">
            {PALETTE_NAMES.map((n) => (
              <div className="pal" key={n}>
                <div className="sw" style={{ background: PALETTE_COLORS[n] }} />
                <div className="nm">{n}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" id="pricing">
        <div className="wrap">
          <h2>{t("price.title")}</h2>
          <p className="lead">{t("price.lead")}</p>
          <div className="pricing">
            <div className="price-card">
              <div className="pkg">Complete Color Analysis</div>
              <div className="amt">$9.99<small> /once</small></div>
              <div className="once">One-time payment · no subscription</div>
              <ul>
                <li>Full 22-palette AI analysis</li>
                <li>Your season + 4 color dimensions</li>
                <li>Personalized makeup guidance</li>
                <li>Best metals & hair color advice</li>
                <li>Top-3 candidates with reasoning</li>
                <li>Colors to avoid</li>
              </ul>
              <button className="lp-btn primary big" onClick={buy} disabled={buying}>
                {buying ? "…" : t("price.cta")}
              </button>
              <div className="buy-note">{buyNote || t("price.secure")}</div>
              <div style={{ marginTop: 14 }}>
                <Link to="/scan" style={{ color: "#d8c9b3", fontSize: 13 }}>{t("price.try")}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="wrap">
          22 Palettes — AI Color Analysis · Based on the Global Color Analysis™ 22 Palette System
          <br />
          <span style={{ fontSize: 12 }}>
            A well-informed starting point — in-person draping remains the gold standard.
          </span>
        </div>
      </footer>
    </div>
  );
}
