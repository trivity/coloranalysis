import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// Vite only exposes VITE_* to the client and does NOT populate process.env for
// server-side middleware. Load .env.local into process.env so the dev API
// (DATABASE_URL, ANTHROPIC_API_KEY, …) works exactly like production.
function loadLocalEnv() {
  const file = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}
loadLocalEnv();

function readJson(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

function sendJson(res, status, body, setCookies) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  if (setCookies && setCookies.length) res.setHeader("Set-Cookie", setCookies);
  res.end(JSON.stringify(body));
}

// Dev middleware mirroring the Vercel serverless functions.
function devApi() {
  return {
    name: "dev-api",
    configureServer(server) {
      // Color-analysis endpoint (single result, or second-opinion)
      server.middlewares.use("/api/analyze", async (req, res) => {
        if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });
        try {
          const { runAnalysis, runSecondOpinion } = await server.ssrLoadModule("/src/lib/analyzeCore.js");
          const body = await readJson(req);
          const out = body?.mode === "second-opinion" ? await runSecondOpinion(body) : await runAnalysis(body);
          sendJson(res, 200, out);
        } catch (err) {
          const status = err?.status || 500;
          const message =
            status >= 500 ? "The analysis service hit an error. Please try again in a moment." : err.message;
          if (status >= 500) console.error("dev analyze error:", err);
          sendJson(res, status, { error: message });
        }
      });

      // Streaming analysis (SSE)
      server.middlewares.use("/api/analyze-stream", async (req, res) => {
        if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        try {
          const { runAnalysisStream } = await server.ssrLoadModule("/src/lib/analyzeCore.js");
          const body = await readJson(req);
          const out = await runAnalysisStream(body, (delta) => send("delta", { text: delta }));
          send("result", out);
        } catch (err) {
          send("error", { error: err.message || "Analysis failed.", status: err.status || 500 });
        } finally {
          res.end();
        }
      });

      // Stripe checkout: POST creates a session, GET verifies one
      server.middlewares.use("/api/checkout", async (req, res) => {
        try {
          const { createCheckout, verifyCheckout } = await server.ssrLoadModule("/src/server/checkout.js");
          if (req.method === "GET") {
            const url = new URL(req.url, "http://localhost");
            const out = await verifyCheckout(url.searchParams.get("session_id"));
            return sendJson(res, 200, out);
          }
          if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });
          const host = req.headers["x-forwarded-host"] || req.headers.host;
          const origin = host ? `http://${host}` : undefined;
          await readJson(req);
          const out = await createCheckout({ origin });
          sendJson(res, 200, out);
        } catch (err) {
          console.error("dev checkout error:", err);
          sendJson(res, 500, { error: err.message || "Checkout failed." });
        }
      });

      // Admin API (catch-all under /api/admin/*)
      server.middlewares.use("/api/admin", async (req, res) => {
        try {
          const { handleAdmin } = await server.ssrLoadModule("/src/server/adminApi.js");
          const { parseCookies } = await server.ssrLoadModule("/src/server/auth.js");
          const url = new URL(req.url, "http://localhost");
          const segments = url.pathname.replace(/^\/+/, "").split("/").filter(Boolean);
          const query = Object.fromEntries(url.searchParams.entries());
          const ctx = {
            method: req.method,
            path: segments,
            query,
            body: await readJson(req),
            cookies: parseCookies(req.headers.cookie),
            ip: (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || null,
            userAgent: req.headers["user-agent"] || null,
            secure: false, // dev over http
          };
          const out = await handleAdmin(ctx);
          sendJson(res, out.status, out.json, out.setCookies);
        } catch (err) {
          console.error("dev admin error:", err);
          sendJson(res, 500, { error: "Server error." });
        }
      });

      // Customer app API (accounts + analyses) under /api/app/*
      server.middlewares.use("/api/app", async (req, res) => {
        try {
          const { handleApp } = await server.ssrLoadModule("/src/server/appApi.js");
          const { parseCookies } = await server.ssrLoadModule("/src/server/auth.js");
          const url = new URL(req.url, "http://localhost");
          const segments = url.pathname.replace(/^\/+/, "").split("/").filter(Boolean);
          const ctx = {
            method: req.method,
            path: segments,
            query: Object.fromEntries(url.searchParams.entries()),
            body: await readJson(req),
            cookies: parseCookies(req.headers.cookie),
            ip: (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || null,
            userAgent: req.headers["user-agent"] || null,
            secure: false,
          };
          const out = await handleApp(ctx);
          sendJson(res, out.status, out.json, out.setCookies);
        } catch (err) {
          console.error("dev app error:", err);
          sendJson(res, 500, { error: "Server error." });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
});
