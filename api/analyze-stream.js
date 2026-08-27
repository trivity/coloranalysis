// Vercel function: streams the analysis reasoning as Server-Sent Events, then a
// final "result" event. Runs on the Node runtime (Fluid Compute) — streaming
// needs no edge runtime.
import { runAnalysisStream } from "../src/lib/analyzeCore.js";

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const body = await readJsonBody(req);
    const out = await runAnalysisStream(body, (delta) => send("delta", { text: delta }));
    send("result", out);
  } catch (err) {
    send("error", { error: err.message || "Analysis failed.", status: err.status || 500 });
  } finally {
    res.end();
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
