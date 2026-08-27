// Admin authentication: bcrypt password hashing + opaque, server-revocable
// DB sessions (more secure than stateless JWT — every session can be killed
// server-side and shows up in the active-sessions view). Max lifetime 7 days.
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { eq, and, isNull, gt } from "drizzle-orm";
import { getDb } from "./db/client.js";
import { users, sessions, adminRoles } from "./db/schema.js";

export const SESSION_COOKIE = "admin_session";
export const CUSTOMER_COOKIE = "customer_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (hard cap)

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}
export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

function sha256(v) {
  return crypto.createHash("sha256").update(v).digest("hex");
}

// Create a session, return the raw token (only time it's ever exposed).
export async function createSession(userId, { ip, userAgent } = {}) {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({
    userId,
    tokenHash: sha256(token),
    ip: ip || null,
    userAgent: userAgent || null,
    expiresAt,
  });
  return { token, expiresAt };
}

// Resolve a raw token to { user, role, session } or null.
export async function resolveSession(token) {
  if (!token) return null;
  const db = getDb();
  const rows = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.tokenHash, sha256(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date())
      )
    )
    .limit(1);
  const session = rows[0];
  if (!session) return null;

  const userRows = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  const user = userRows[0];
  if (!user || user.deletedAt || user.status === "suspended" || !user.adminRoleId) return null;

  const roleRows = await db.select().from(adminRoles).where(eq(adminRoles.id, user.adminRoleId)).limit(1);
  return { user, role: roleRows[0] || null, session };
}

export async function revokeSession(token) {
  if (!token) return;
  const db = getDb();
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.tokenHash, sha256(token)));
}

export async function revokeAllUserSessions(userId) {
  const db = getDb();
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
}

// Resolve a customer session (any active, non-deleted user; no admin role needed).
export async function resolveCustomerSession(token) {
  if (!token) return null;
  const db = getDb();
  const rows = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.tokenHash, sha256(token)), isNull(sessions.revokedAt), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const session = rows[0];
  if (!session) return null;
  const userRows = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  const user = userRows[0];
  if (!user || user.deletedAt || user.status === "suspended") return null;
  return { user, session };
}

// ─── Cookie helpers ───
export function buildSessionCookie(token, { expiresAt, secure, name = SESSION_COOKIE }) {
  const parts = [`${name}=${token}`, "HttpOnly", "Path=/", "SameSite=Lax", `Expires=${expiresAt.toUTCString()}`];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearCookie({ secure, name = SESSION_COOKIE } = {}) {
  const parts = [`${name}=`, "HttpOnly", "Path=/", "SameSite=Lax", "Expires=Thu, 01 Jan 1970 00:00:00 GMT"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}
