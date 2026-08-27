// Shared analysis handler. Provider resolution order:
//   1. Active provider configured in the admin (ai_providers table) with a key.
//   2. Fallback: ANTHROPIC_API_KEY env (Claude), for back-compat.
//   3. No key anywhere: a clearly-labeled demo result so the flow still works.
import { buildSystemPrompt } from "./buildSystemPrompt.js";
import { validateResult } from "./analysisSchema.js";
import { PALETTES } from "../data/palettes.js";

const MAX_IMAGES = 3;

export async function runAnalysis(payload) {
  const images = normalizeImages(payload && payload.images);
  if (!images.length) {
    const err = new Error("No images provided. Please add at least one photo.");
    err.status = 400;
    throw err;
  }

  // Optional purchase gating. Off by default so the demo/analyzer stays usable;
  // set REQUIRE_PURCHASE=1 to require a paid $9.99 access token per scan.
  const gated = process.env.REQUIRE_PURCHASE === "1";
  const accessToken = payload && typeof payload.accessToken === "string" ? payload.accessToken : "";
  if (gated) {
    const { isRedeemable } = await import("../server/checkout.js");
    if (!(await isRedeemable(accessToken))) {
      const err = new Error("This scan requires a purchase. Please buy the package to continue.");
      err.status = 402;
      throw err;
    }
  }

  const cfg = await resolveProvider();
  if (!cfg) return { result: demoResult(), demo: true };

  const { runProvider } = await import("../server/providers.js");
  const system = buildSystemPrompt();

  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    let text;
    try {
      text = await runProvider(cfg.provider, { apiKey: cfg.apiKey, model: cfg.model }, system, images);
    } catch (e) {
      const err = new Error(e.message || "The analysis provider returned an error.");
      err.status = 502;
      throw err;
    }
    const parsed = parseJson(text);
    if (parsed) {
      const { ok, result, error } = validateResult(parsed);
      if (ok) {
        if (gated) {
          const { redeemAccessToken } = await import("../server/checkout.js");
          await redeemAccessToken(accessToken); // consume one scan
        }
        return { result, demo: false, provider: cfg.provider };
      }
      lastError = error;
    } else {
      lastError = "Response was not parseable JSON.";
    }
  }
  const err = new Error(`Analysis could not be completed: ${lastError}`);
  err.status = 502;
  throw err;
}

// Run the analysis with live streaming of the model's reasoning via onDelta.
// Returns { result, provider, demo }.
export async function runAnalysisStream(payload, onDelta) {
  const images = normalizeImages(payload && payload.images);
  if (!images.length) {
    const err = new Error("No images provided.");
    err.status = 400;
    throw err;
  }
  const gated = process.env.REQUIRE_PURCHASE === "1";
  const accessToken = payload && typeof payload.accessToken === "string" ? payload.accessToken : "";
  if (gated) {
    const { isRedeemable } = await import("../server/checkout.js");
    if (!(await isRedeemable(accessToken))) {
      const err = new Error("This scan requires a purchase.");
      err.status = 402;
      throw err;
    }
  }
  const cfg = await resolveProvider();
  if (!cfg) {
    // No provider: emit a short simulated reasoning, return demo.
    for (const line of ["Assessing skin undertone… ", "Reading hair level and eye clarity… ", "Weighing contrast and chroma… "]) {
      onDelta(line);
      await sleep(280);
    }
    return { result: demoResult(), demo: true };
  }
  const { runProviderStream, runProvider } = await import("../server/providers.js");
  const system = buildSystemPrompt();
  let text = "";
  try {
    text = await runProviderStream(cfg.provider, cfg, system, images, onDelta);
  } catch (e) {
    const err = new Error(e.message || "Provider streaming error.");
    err.status = 502;
    throw err;
  }
  let parsed = parseJson(text);
  let v = parsed ? validateResult(parsed) : { ok: false };
  if (!v.ok) {
    // Fall back to a strict non-stream call to get clean JSON.
    const clean = await runProvider(cfg.provider, cfg, system, images).catch(() => "");
    parsed = parseJson(clean);
    v = parsed ? validateResult(parsed) : { ok: false };
  }
  if (!v.ok) {
    const err = new Error("Analysis could not be completed.");
    err.status = 502;
    throw err;
  }
  if (gated) {
    const { redeemAccessToken } = await import("../server/checkout.js");
    await redeemAccessToken(accessToken);
  }
  return { result: v.result, provider: cfg.provider, demo: false };
}

// Second opinion: run every provider that has a key, return each verdict.
export async function runSecondOpinion(payload) {
  const images = normalizeImages(payload && payload.images);
  if (!images.length) {
    const err = new Error("No images provided.");
    err.status = 400;
    throw err;
  }
  const providers = await resolveAllProviders();
  if (!providers.length) return { opinions: [], demo: true };
  const { runProvider } = await import("../server/providers.js");
  const system = buildSystemPrompt();
  const opinions = await Promise.all(
    providers.slice(0, 3).map(async (cfg) => {
      try {
        const text = await runProvider(cfg.provider, cfg, system, images);
        const parsed = parseJson(text);
        const v = parsed ? validateResult(parsed) : { ok: false };
        if (!v.ok) return { provider: cfg.provider, error: "invalid response" };
        return { provider: cfg.provider, finalPalette: v.result.finalPalette, confidence: v.result.confidence, undertone: v.result.undertone };
      } catch (e) {
        return { provider: cfg.provider, error: (e.message || "error").slice(0, 80) };
      }
    })
  );
  return { opinions };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// All providers that have a stored key (+ env anthropic fallback).
async function resolveAllProviders() {
  const out = [];
  try {
    const { getDb } = await import("../server/db/client.js");
    const { aiProviders } = await import("../server/db/schema.js");
    const { decrypt } = await import("../server/crypto.js");
    const rows = await getDb().select().from(aiProviders);
    for (const r of rows) {
      if (r.apiKeyEnc) {
        try {
          out.push({ provider: r.provider, apiKey: decrypt(r.apiKeyEnc), model: r.model || null });
        } catch {
          /* skip undecryptable */
        }
      }
    }
  } catch {
    /* DB unavailable */
  }
  if (!out.some((p) => p.provider === "anthropic") && process.env.ANTHROPIC_API_KEY) {
    out.push({ provider: "anthropic", apiKey: process.env.ANTHROPIC_API_KEY, model: process.env.ANALYSIS_MODEL || null });
  }
  return out;
}

// Resolve the provider + decrypted key, or null for demo mode.
async function resolveProvider() {
  try {
    const { getDb } = await import("../server/db/client.js");
    const { aiProviders } = await import("../server/db/schema.js");
    const { decrypt } = await import("../server/crypto.js");
    const { eq } = await import("drizzle-orm");
    const rows = await getDb().select().from(aiProviders).where(eq(aiProviders.isActive, true)).limit(1);
    const row = rows[0];
    if (row && row.apiKeyEnc) {
      return { provider: row.provider, apiKey: decrypt(row.apiKeyEnc), model: row.model || null };
    }
  } catch {
    // DB not reachable or not configured — fall through to env/demo.
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: "anthropic", apiKey: process.env.ANTHROPIC_API_KEY, model: process.env.ANALYSIS_MODEL || null };
  }
  return null;
}

function normalizeImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .filter((i) => i && typeof i.base64 === "string" && i.base64.length > 0)
    .slice(0, MAX_IMAGES)
    .map((i) => ({ base64: i.base64, mediaType: typeof i.mediaType === "string" ? i.mediaType : "image/jpeg" }));
}

function parseJson(text) {
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function demoResult() {
  const name = "Soft Autumn";
  const p = PALETTES[name];
  return {
    characteristics: {
      skin: "Light-to-medium, luminous, slightly golden with possible freckles",
      hair: "Medium warm brown, level ~6, matte with soft copper tones",
      eyes: "Soft hazel-green, gentle clarity, webbing pattern",
      contrast: "Low to medium — features sit close in value",
    },
    undertone: p.undertone,
    value: "Medium",
    chroma: p.chroma,
    contrast: p.contrast,
    top3: [
      { palette: "Soft Autumn", why: "Muted warmth with low contrast and matte finish" },
      { palette: "Soft Summer", why: "Also soft and low-contrast, but leans cooler" },
      { palette: "Warm Autumn", why: "Shares warmth but is more saturated than observed" },
    ],
    finalPalette: name,
    confidence: "medium",
    reasoning:
      "DEMO RESULT (no AI provider configured). Configure a provider + API key in the admin Settings to run a real analysis of your photos.",
  };
}
