// Result contract + guard for the analysis output.
import { PALETTES } from "../data/palettes.js";

const UNDERTONES = ["Warm", "Cool", "Neutral", "Neutral-Warm", "Neutral-Cool"];
const VALUES = ["Light", "Medium", "Dark"];
const CHROMAS = ["Vivid", "Medium", "Soft"];
const CONFIDENCES = ["high", "medium", "low"];

/** True only if name is one of the 22 canonical palette names. */
export function isValidPalette(name) {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(PALETTES, name);
}

/**
 * Validate + normalize a raw model result.
 * Returns { ok: true, result } or { ok: false, error }.
 * Only finalPalette validity is strictly enforced (it drives the UI lookup);
 * other fields are coerced to safe defaults so a slightly-off response still renders.
 */
export function validateResult(raw) {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Response was not a JSON object." };
  }
  if (!isValidPalette(raw.finalPalette)) {
    return {
      ok: false,
      error: `finalPalette "${raw.finalPalette}" is not one of the 22 palettes.`,
    };
  }

  const top3 = Array.isArray(raw.top3)
    ? raw.top3
        .filter((t) => t && isValidPalette(t.palette))
        .slice(0, 3)
        .map((t) => ({ palette: t.palette, why: str(t.why) }))
    : [];

  const c = raw.characteristics || {};
  const result = {
    characteristics: {
      skin: str(c.skin),
      hair: str(c.hair),
      eyes: str(c.eyes),
      contrast: str(c.contrast),
    },
    undertone: oneOf(raw.undertone, UNDERTONES, PALETTES[raw.finalPalette].undertone),
    value: oneOf(raw.value, VALUES, firstWord(PALETTES[raw.finalPalette].value)),
    chroma: oneOf(raw.chroma, CHROMAS, PALETTES[raw.finalPalette].chroma),
    contrast: str(raw.contrast) || PALETTES[raw.finalPalette].contrast,
    top3: top3.length ? top3 : [{ palette: raw.finalPalette, why: "Primary determination" }],
    finalPalette: raw.finalPalette,
    confidence: oneOf(String(raw.confidence || "").toLowerCase(), CONFIDENCES, "medium"),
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
function firstWord(v) {
  const w = String(v || "").split(/[ ,]/)[0];
  return VALUES.includes(w) ? w : "Medium";
}
