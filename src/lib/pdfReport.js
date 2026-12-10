import { jsPDF } from "jspdf";
import { PALETTES } from "../data/palettes.js";
import { gcaColors, GCA_REPRESENTATIVE } from "../data/gcaPalettes.js";

function hexToRgb(hex) {
  let h = String(hex).replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const ACCENT = [168, 116, 63];
const W = 210;

export function generatePdf(result, { shareUrl } = {}) {
  const name = result.finalPalette;
  const p = PALETTES[name];
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 20;

  doc.setFont("times", "bold");
  doc.setTextColor(...ACCENT);
  doc.setFontSize(22);
  doc.text("22 Palettes", 20, y);
  doc.setFont("times", "normal");
  doc.setTextColor(120);
  doc.setFontSize(10);
  doc.text("GLOBAL COLOR ANALYSIS — VIRTUAL REPORT", 20, y + 6);
  y += 18;

  const [hr, hg, hb] = hexToRgb(GCA_REPRESENTATIVE[name] || "#888");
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
  y += 16;

  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.setTextColor(40);
  doc.text(`Undertone: ${result.undertone}    Value: ${result.value}    Chroma: ${result.chroma}    Contrast: ${result.contrast}    Confidence: ${result.confidence}`, 20, y);
  y += 10;

  // 24 colors
  section(doc, "Your 24 colors", y); y += 4;
  const colors = gcaColors(name);
  const sw = 14, gap = 2.5, perRow = 12;
  colors.forEach((c, i) => {
    const col = i % perRow, row = Math.floor(i / perRow);
    const [r, g, b] = hexToRgb(c);
    doc.setFillColor(r, g, b);
    doc.roundedRect(20 + col * (sw + gap), y + row * (sw + gap), sw, sw, 1.2, 1.2, "F");
  });
  y += 2 * (sw + gap) + 4;

  if (result.reasoning) { section(doc, "Why this palette", y); y += 5; y = paragraph(doc, result.reasoning, y) + 3; }

  if (Array.isArray(result.path) && result.path.length) {
    section(doc, "How we got here", y); y += 5;
    for (const s of result.path) {
      y = checkPage(doc, y);
      y = paragraph(doc, `• ${s.step}: ${s.comparison} → ${s.winner}. ${s.observations || ""}`, y) + 1;
    }
    y += 2;
  }
  if (result.runnerUp?.palette) { y = kv(doc, "Runner-up", `${result.runnerUp.palette} — ${result.runnerUp.why}`, y); }

  y = checkPage(doc, y);
  y = kv(doc, "Foundation", p.makeup.foundation, y);
  y = kv(doc, "Bronzer / contour", p.makeup.bronzer, y);
  y = kv(doc, "Mascara / liner", p.makeup.mascara, y);
  y = kv(doc, "Lip & blush", p.makeup.lipBlush, y);
  y = kv(doc, "Best metals", (result.metalsBest && result.metalsBest.length ? result.metalsBest.join(", ") : p.metals.best), y);
  y = kv(doc, "Avoid near face", result.colorsToAvoid || p.makeup.avoid, y);
  y = kv(doc, "Hair color", p.hairAdvice.color, y);
  y += 4;

  y = checkPage(doc, y);
  doc.setDrawColor(220); doc.line(20, y, W - 20, y); y += 6;
  doc.setFontSize(9); doc.setTextColor(130);
  const conf = `Confidence: ${result.confidence}${result.confidenceLimited ? " — " + result.confidenceLimited : ""}`;
  y = paragraph(doc, conf, y) + 2;
  if (shareUrl) { doc.text(`View online: ${shareUrl}`, 20, y); y += 5; }
  doc.text("A well-informed starting point — in-person draping with a trained GCA analyst remains the gold standard.", 20, y);

  doc.save(`color-analysis-${name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
}

function section(doc, title, y) {
  doc.setFont("times", "bold"); doc.setFontSize(9); doc.setTextColor(...ACCENT);
  doc.text(title.toUpperCase(), 20, y);
}
function kv(doc, k, v, y) {
  y = checkPage(doc, y);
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
function checkPage(doc, y) {
  if (y > 270) { doc.addPage(); return 20; }
  return y;
}
