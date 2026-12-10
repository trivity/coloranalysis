// Browser-side client for the analysis endpoints.
import { toBase64 } from "./imagePrep.js";

function buildPayload(preparedImages, extra = {}) {
  let accessToken = "";
  try {
    accessToken = sessionStorage.getItem("ca_access_token") || "";
  } catch {
    /* unavailable */
  }
  return {
    images: preparedImages.map((img) => ({ base64: toBase64(img.dataUrl), mediaType: img.mediaType })),
    accessToken,
    ...extra,
  };
}

async function postJson(url, payload) {
  let resp;
  try {
    resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not reach the analysis service. Check your connection and try again.");
  }
  let data = null;
  try { data = await resp.json(); } catch { /* ignore */ }
  if (!resp.ok) throw new Error((data && data.error) || `Analysis failed (${resp.status}).`);
  return data;
}

export async function analyzePhotos(preparedImages, notes) {
  const data = await postJson("/api/analyze", buildPayload(preparedImages, { notes }));
  if (!data || !data.result) throw new Error("Unexpected response from the analysis service.");
  return data;
}

export async function secondOpinion(preparedImages, notes) {
  return postJson("/api/analyze", buildPayload(preparedImages, { mode: "second-opinion", notes }));
}

// Streaming analysis via SSE. Calls onReasoning(textChunk) as the model thinks;
// resolves with { result, demo, provider }.
export async function analyzePhotosStream(preparedImages, onReasoning, notes) {
  let resp;
  try {
    resp = await fetch("/api/analyze-stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload(preparedImages, { notes })),
    });
  } catch {
    throw new Error("Could not reach the analysis service.");
  }
  if (!resp.ok || !resp.body) throw new Error(`Analysis failed (${resp.status}).`);

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "", final = null, errorMsg = null;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const frames = buf.split("\n\n");
    buf = frames.pop() || "";
    for (const frame of frames) {
      let event = "message", data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;
      let parsed;
      try { parsed = JSON.parse(data); } catch { continue; }
      if (event === "delta" && parsed.text) onReasoning(parsed.text);
      else if (event === "result") final = parsed;
      else if (event === "error") errorMsg = parsed.error;
    }
  }
  if (errorMsg) throw new Error(errorMsg);
  if (!final || !final.result) throw new Error("The analysis did not complete. Please try again.");
  return final;
}
