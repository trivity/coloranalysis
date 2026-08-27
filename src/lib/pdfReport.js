import { jsPDF } from "jspdf";
import { PALETTES, PALETTE_COLORS } from "../data/palettes.js";
import { swatchesFor } from "./paletteSwatches.js";

function hexToRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function hslStrToRgb(str) {
  const m = str.match(/hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/);
  if (!m) return [136, 136, 136];
  let [h, s, l] = [parseFloat(m[1]) / 360, parseFloat(m[2]) / 100, parseFloat(m[3]) / 100];
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const t = (x) => {
    if (x < 0) x += 1; if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [t(h + 1 / 3), t(h), t(h - 1 / 3)].map((v) => Math.round(v * 255));
}

const ACCENT = [168, 116, 63]; // brand brown

export function generatePdf(result, { shareUrl } = {}) {
  const name = result.finalPalette;
  const p = PALETTES[name];
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  let y = 20;

  doc.setFont("times", "bold");
  doc.setTextColor(...ACCENT);
  doc.setFontSize(22);
  doc.text("22 Palettes", 20, y);
  doc.setFont("times", "normal");
  doc.setTextColor(120);
  doc.setFontSize(10);
  doc.text("AI COLOR ANALYSIS REPORT", 20, y + 6);
  y += 18;

  // Palette hero
  const [hr, hg, hb] = hexToRgb(PALETTE_COLORS[name] || "#888");
  doc.setFillColor(hr, hg, hb);
  doc.circle(26, y, 6, "F");
  doc.setTextColor(30);
  doc.setFont("times", "bold");
  doc.setFontSize(20);
  doc.text(name, 36, y + 2);
  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.setTextColor(110);
  doc.text(`${p.category} — ${p.description}`, 36, y + 8);
  y += 18;

  // Dimensions
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(40);
  const dims = `Undertone: ${result.undertone}    Value: ${result.value}    Chroma: ${result.chroma}    Contrast: ${result.contrast}    Confidence: ${result.confidence}`;
  doc.text(dims, 20, y);
  y += 10;

  // Swatches
  section(doc, "Your colors", y);
  y += 5;
  const sw = swatchesFor(name);
  let x = 20;
  sw.all.forEach((s) => {
    const [r, g, b] = hslStrToRgb(s.hex);
    doc.setFillColor(r, g, b);
    doc.roundedRect(x, y, 20, 14, 1.5, 1.5, "F");
    x += 23;
  });
  y += 22;

  // Reasoning
  if (result.reasoning) {
    section(doc, "Why this palette", y); y += 5;
    y = paragraph(doc, result.reasoning, y);
    y += 4;
  }

  // Guidance blocks
  y = kv(doc, "Foundation", p.makeup.foundation, y);
  y = kv(doc, "Bronzer / contour", p.makeup.bronzer, y);
  y = kv(doc, "Mascara / liner", p.makeup.mascara, y);
  y = kv(doc, "Lip & blush", p.makeup.lipBlush, y);
  y = kv(doc, "Avoid", p.makeup.avoid, y);
  y = kv(doc, "Best metals", `${p.metals.best}${p.metals.good.length ? " (also " + p.metals.good.join(", ") + ")" : ""}`, y);
  y = kv(doc, "Hair color", p.hairAdvice.color, y);
  y += 6;

  doc.setDrawColor(220);
  doc.line(20, y, W - 20, y);
  y += 6;
  doc.setFontSize(9);
  doc.setTextColor(130);
  if (shareUrl) { doc.text(`View online: ${shareUrl}`, 20, y); y += 5; }
  doc.text("A well-informed starting point — in-person draping remains the gold standard.", 20, y);

  doc.save(`color-analysis-${name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
}

function section(doc, title, y) {
  doc.setFont("times", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...ACCENT);
  doc.text(title.toUpperCase(), 20, y);
}
function kv(doc, k, v, y) {
  doc.setFont("times", "bold"); doc.setFontSize(10); doc.setTextColor(60);
  doc.text(`${k}:`, 20, y);
  doc.setFont("times", "normal"); doc.setTextColor(40);
  const lines = doc.splitTextToSize(String(v), 150);
  doc.text(lines, 55, y);
  return y + Math.max(6, lines.length * 5);
}
function paragraph(doc, text, y) {
  doc.setFont("times", "normal"); doc.setFontSize(10); doc.setTextColor(50);
  const lines = doc.splitTextToSize(String(text), 170);
  doc.text(lines, 20, y);
  return y + lines.length * 5;
}
