// AES-256-GCM encryption for secrets at rest (API keys). Key from SETTINGS_SECRET
// (64 hex chars = 32 bytes). Ciphertext format: base64(iv).base64(tag).base64(ct)
import crypto from "node:crypto";

function key() {
  // Strip whitespace / stray chars (e.g. a CR from Windows env values) so the
  // key is always exactly 32 bytes.
  const hex = (process.env.SETTINGS_SECRET || "").replace(/[^0-9a-fA-F]/g, "");
  if (hex.length < 64) throw new Error("SETTINGS_SECRET must be 64 hex chars (32 bytes).");
  const buf = Buffer.from(hex.slice(0, 64), "hex");
  if (buf.length !== 32) throw new Error("SETTINGS_SECRET did not decode to 32 bytes.");
  return buf;
}

export function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${ct.toString("base64")}`;
}

export function decrypt(payload) {
  const [ivB, tagB, ctB] = String(payload).split(".");
  if (!ivB || !tagB || !ctB) throw new Error("Malformed ciphertext.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(ivB, "base64"));
  decipher.setAuthTag(Buffer.from(tagB, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ctB, "base64")), decipher.final()]).toString("utf8");
}

// Mask a key for display: show last 4 only.
export function maskKey(plainOrNull) {
  if (!plainOrNull) return null;
  const s = String(plainOrNull);
  return `••••••••${s.slice(-4)}`;
}
