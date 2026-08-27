// Vercel function for /api/app/* (customer accounts + analyses). Mirrors api/admin.js.
import { handleApp } from "../src/server/appApi.js";
import { parseCookies } from "../src/server/auth.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  try {
    const rawPath = req.query.path;
    const joined = Array.isArray(rawPath) ? rawPath.join("/") : rawPath || "";
    const path = joined.split("/").filter(Boolean);
    const { path: _omit, ...query } = req.query;

    const ctx = {
      method: req.method,
      path,
      query,
      body: await readJsonBody(req),
      cookies: parseCookies(req.headers.cookie),
      ip: (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || null,
      userAgent: req.headers["user-agent"] || null,
      secure: String(req.headers["x-forwarded-proto"] || "").includes("https"),
    };

    const out = await handleApp(ctx);
    if (out.setCookies && out.setCookies.length) res.setHeader("Set-Cookie", out.setCookies);
    return res.status(out.status).json(out.json);
  } catch (e) {
    console.error("app api error:", e);
    return res.status(500).json({ error: "Server error. Please try again." });
  }
}

async function readJsonBody(req) {
  if (req.method === "GET" || req.method === "HEAD") return {};
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return {}; }
}
