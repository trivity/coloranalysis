// Browser-side client for the analysis endpoint.
import { toBase64 } from "./imagePrep.js";

/**
 * @param {Array<{dataUrl: string, mediaType: string}>} preparedImages
 * @returns {Promise<{result: object, demo: boolean}>}
 */
export async function analyzePhotos(preparedImages) {
  const images = preparedImages.map((img) => ({
    base64: toBase64(img.dataUrl),
    mediaType: img.mediaType,
  }));
  let accessToken = "";
  try {
    accessToken = sessionStorage.getItem("ca_access_token") || "";
  } catch {
    /* sessionStorage unavailable */
  }

  let resp;
  try {
    resp = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images, accessToken }),
    });
  } catch {
    throw new Error("Could not reach the analysis service. Check your connection and try again.");
  }

  let data = null;
  try {
    data = await resp.json();
  } catch {
    /* leave data null */
  }

  if (!resp.ok) {
    const msg = (data && data.error) || `Analysis failed (${resp.status}). Please try again.`;
    throw new Error(msg);
  }
  if (!data || !data.result) {
    throw new Error("The analysis service returned an unexpected response. Please try again.");
  }
  return data;
}
