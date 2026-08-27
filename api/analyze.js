// Vercel function: POST runs the color analysis. body.mode === "second-opinion"
// returns per-provider verdicts instead of a single result.
import { runAnalysis, runSecondOpinion } from "../src/lib/analyzeCore.js";

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  try {
    const body = await readJsonBody(req);
    const out = body?.mode === "second-opinion" ? await runSecondOpinion(body) : await runAnalysis(body);
    return res.status(200).json(out);
  } catch (err) {
    const status = err && err.status ? err.status : 500;
    const message =
      status >= 500 ? "The analysis service hit an error. Please try again in a moment." : err.message || "Bad request.";
    if (status >= 500) console.error("analyze error:", err);
    return res.status(status).json({ error: message });
  }
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return {}; }
}
