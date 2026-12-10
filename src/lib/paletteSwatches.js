// Swatch sets drawn from the authoritative GCA 24-color palettes (not generated).
// Keeps the { neutrals, accents, all } shape used by the drape, capsule, and PDF.
import { gcaColors, SLOT_FAMILIES } from "../data/gcaPalettes.js";
import { PALETTE_COLORS } from "../data/palettes.js";

export function swatchesFor(name) {
  const c = gcaColors(name);
  if (!c.length) {
    const base = PALETTE_COLORS[name] || "#888888";
    return { neutrals: [{ hex: base, label: "Signature" }], accents: [], all: [{ hex: base, label: "Signature" }] };
  }
  const neutrals = [
    { hex: c[SLOT_FAMILIES.white], label: "Best white" },
    { hex: c[17], label: "Neutral" },
    { hex: c[19], label: "Deep neutral" },
  ];
  const accents = [
    { hex: c[8], label: "Signature red" },
    { hex: c[0], label: "Teal / green" },
    { hex: c[3], label: "Yellow" },
    { hex: c[6], label: "Orange / coral" },
    { hex: c[13], label: "Berry / purple" },
    { hex: c[22], label: "Blue / aqua" },
  ];
  return { neutrals, accents, all: [...neutrals, ...accents] };
}

// The full 24-color wheel for the final reveal.
export function fullWheel(name) {
  return gcaColors(name);
}
