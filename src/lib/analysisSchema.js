// Result contract + guard for the GCA analysis output.
import { PALETTES } from "../data/palettes.js";

const UNDERTONES = ["Warm", "Cool", "Neutral", "Neutral-Warm", "Neutral-Cool"];
const VALUES = ["Light", "Light-Medium", "Medium", "Medium-Dark", "Dark"];
const CHROMAS = ["Vivid", "Medium", "Soft"];
const CONTRASTS = ["High", "Medium", "Low"];
const CONFIDENCES = ["high", "medium", "low"];
const METALS = ["Rose Gold", "Bright Gold", "Dark Gold", "Bright Silver", "Soft Silver"];

export function isValidPalette(name) {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(PALETTES, name);
}

export function validateResult(raw) {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Response was not a JSON object." };
  if (!isValidPalette(raw.finalPalette)) {
    return { ok: false, error: `finalPalette "${raw.finalPalette}" is not one of the 22 palettes.` };
  }
  const p = PALETTES[raw.finalPalette];

  const top3 = Array.isArray(raw.top3)
    ? raw.top3.filter((t) => t && isValidPalette(t.palette)).slice(0, 3).map((t) => ({ palette: t.palette, why: str(t.why) }))
    : [];

  const path = Array.isArray(raw.path)
    ? raw.path.slice(0, 8).map((s) => ({ step: str(s.step), comparison: str(s.comparison), winner: str(s.winner), observations: str(s.observations) })).filter((s) => s.comparison || s.winner)
    : [];

  const metalsBest = Array.isArray(raw.metalsBest)
    ? raw.metalsBest.filter((m) => METALS.includes(m)).slice(0, 2)
    : [];

  const runnerUp = raw.runnerUp && isValidPalette(raw.runnerUp.palette)
    ? { palette: raw.runnerUp.palette, why: str(raw.runnerUp.why) }
    : null;

  const c = raw.characteristics || {};
  const result = {
    characteristics: { skin: str(c.skin), hair: str(c.hair), eyes: str(c.eyes), contrast: str(c.contrast) },
    undertone: oneOf(raw.undertone, UNDERTONES, p.undertone),
    value: oneOf(raw.value, VALUES, normalizeValue(p.value)),
    chroma: oneOf(raw.chroma, CHROMAS, p.chroma),
    contrast: oneOf(raw.contrast, CONTRASTS, "Medium"),
    path,
    top3: top3.length ? top3 : [{ palette: raw.finalPalette, why: "Primary determination" }],
    finalPalette: raw.finalPalette,
    runnerUp,
    metalsBest: metalsBest.length ? metalsBest : (p.metals ? [p.metals.best] : []),
    colorsToAvoid: str(raw.colorsToAvoid) || (p.makeup ? p.makeup.avoid : ""),
    confidence: oneOf(String(raw.confidence || "").toLowerCase(), CONFIDENCES, "medium"),
    confidenceLimited: str(raw.confidenceLimited),
    reasoning: str(raw.reasoning),
  };
  return { ok: true, result };
}

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}
function oneOf(v, allowed, fallback) {
  return allowed.includes(v) ? v : fallback;
}
function normalizeValue(v) {
  const s = String(v || "");
  if (/dark/i.test(s)) return "Dark";
  if (/light/i.test(s)) return "Light";
  return "Medium";
}
