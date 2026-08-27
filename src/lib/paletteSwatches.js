// Generates a harmonized swatch set for each palette from its representative
// color + season dimensions. Used by the virtual drape and capsule wardrobe.
import { PALETTES, PALETTE_COLORS } from "../data/palettes.js";

function hexToHsl(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hue = 0, sat = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d) {
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) hue = ((b - r) / d + 2) / 6;
    else hue = ((r - g) / d + 4) / 6;
  }
  return { h: hue * 360, s: sat * 100, l: l * 100 };
}

function hsl(h, s, l) {
  return `hsl(${Math.round((h + 360) % 360)} ${clamp(s, 0, 100)}% ${clamp(l, 0, 100)}%)`;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Saturation/lightness targets from chroma + value.
function targets(p) {
  const sat = p.chroma === "Vivid" ? 72 : p.chroma === "Soft" ? 32 : 52;
  const lit = String(p.value).startsWith("Light") ? 64 : String(p.value).startsWith("Dark") ? 40 : 52;
  return { sat, lit };
}

// Neutral hue by undertone.
function neutralHue(undertone) {
  if (undertone.includes("Warm")) return 34; // beige/camel
  if (undertone.includes("Cool")) return 222; // cool grey/taupe
  return 30; // near-neutral
}

export function swatchesFor(name) {
  const p = PALETTES[name];
  const base = hexToHsl(PALETTE_COLORS[name] || "#888888");
  const { sat, lit } = targets(p);
  const nh = neutralHue(p.undertone);
  const nSat = p.undertone === "Neutral" ? 8 : 14;

  const neutrals = [
    { hex: hsl(nh, nSat, 90), label: "Soft white" },
    { hex: hsl(nh, nSat + 6, 62), label: "Neutral" },
    { hex: hsl(nh, nSat + 4, 30), label: "Deep neutral" },
  ];

  const accents = [
    { hex: hsl(base.h, sat, lit), label: "Signature" },
    { hex: hsl(base.h - 28, sat, lit + 8), label: "Light accent" },
    { hex: hsl(base.h + 28, sat, lit - 8), label: "Rich accent" },
    { hex: hsl(base.h + 55, sat - 6, lit), label: "Fresh accent" },
    { hex: hsl(base.h + 175, sat - 12, lit + 4), label: "Contrast pop" },
  ];

  return { neutrals, accents, all: [...neutrals, ...accents] };
}
