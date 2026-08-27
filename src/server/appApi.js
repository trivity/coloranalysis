// Customer-facing API: accounts + saved analyses + public share.
// Framework-agnostic: takes a normalized ctx, returns { status, json, setCookies }.
import crypto from "node:crypto";
import { eq, and, desc, isNull } from "drizzle-orm";
import { getDb } from "./db/client.js";
import { users, analyses } from "./db/schema.js";
import {
  hashPassword,
  verifyPassword,
  createSession,
  resolveCustomerSession,
  revokeSession,
  buildSessionCookie,
  buildClearCookie,
  CUSTOMER_COOKIE,
} from "./auth.js";

function json(status, body, setCookies = []) {
  return { status, json: body, setCookies };
}
const err = (s, m) => json(s, { error: m });

function shareId() {
  return crypto.randomBytes(9).toString("base64url");
}

export async function handleApp(ctx) {
  const route = `${ctx.method} /${ctx.path.join("/")}`;

  switch (route) {
    case "POST /account/signup":
      return signup(ctx);
    case "POST /account/login":
      return login(ctx);
    case "POST /account/logout":
      return logout(ctx);
    case "GET /account/me":
      return me(ctx);
    case "GET /account/history":
      return history(ctx);
    case "POST /analyses/save":
      return saveAnalysis(ctx);
    case "GET /analyses/get":
      return getAnalysis(ctx);
    default:
      return err(404, "Unknown route.");
  }
}

async function currentUser(ctx) {
  const auth = await resolveCustomerSession(ctx.cookies[CUSTOMER_COOKIE]);
  return auth ? auth.user : null;
}

async function signup(ctx) {
  const email = String(ctx.body?.email || "").trim().toLowerCase();
  const password = String(ctx.body?.password || "");
  const name = String(ctx.body?.name || "").trim() || null;
  if (!email.includes("@")) return err(400, "Enter a valid email.");
  if (password.length < 8) return err(400, "Password must be at least 8 characters.");
  const db = getDb();
  const dupe = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (dupe[0]) return err(409, "An account with that email already exists.");
  const passwordHash = await hashPassword(password);
  const ins = await db.insert(users).values({ email, name, passwordHash, status: "active" }).returning({ id: users.id });
  const { token, expiresAt } = await createSession(ins[0].id, { ip: ctx.ip, userAgent: ctx.userAgent });
  return json(200, { ok: true, user: { email, name } }, [
    buildSessionCookie(token, { expiresAt, secure: ctx.secure, name: CUSTOMER_COOKIE }),
  ]);
}

async function login(ctx) {
  const email = String(ctx.body?.email || "").trim().toLowerCase();
  const password = String(ctx.body?.password || "");
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  const ok = user && !user.deletedAt && user.status === "active" && (await verifyPassword(password, user.passwordHash));
  if (!ok) return err(401, "Invalid email or password.");
  const { token, expiresAt } = await createSession(user.id, { ip: ctx.ip, userAgent: ctx.userAgent });
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  return json(200, { ok: true, user: { email: user.email, name: user.name } }, [
    buildSessionCookie(token, { expiresAt, secure: ctx.secure, name: CUSTOMER_COOKIE }),
  ]);
}

async function logout(ctx) {
  await revokeSession(ctx.cookies[CUSTOMER_COOKIE]);
  return json(200, { ok: true }, [buildClearCookie({ secure: ctx.secure, name: CUSTOMER_COOKIE })]);
}

async function me(ctx) {
  const user = await currentUser(ctx);
  if (!user) return err(401, "Not signed in.");
  return json(200, { user: { email: user.email, name: user.name } });
}

async function history(ctx) {
  const user = await currentUser(ctx);
  if (!user) return err(401, "Not signed in.");
  const db = getDb();
  const rows = await db
    .select({ shareId: analyses.shareId, result: analyses.result, provider: analyses.provider, createdAt: analyses.createdAt })
    .from(analyses)
    .where(eq(analyses.userId, user.id))
    .orderBy(desc(analyses.createdAt))
    .limit(50);
  return json(200, {
    analyses: rows.map((r) => ({
      shareId: r.shareId,
      finalPalette: r.result?.finalPalette,
      confidence: r.result?.confidence,
      provider: r.provider,
      createdAt: r.createdAt,
    })),
  });
}

async function saveAnalysis(ctx) {
  const result = ctx.body?.result;
  if (!result || typeof result !== "object" || !result.finalPalette) return err(400, "A result is required.");
  const user = await currentUser(ctx);
  const db = getDb();
  const sid = shareId();
  await db.insert(analyses).values({
    userId: user?.id || null,
    shareId: sid,
    result,
    provider: typeof ctx.body?.provider === "string" ? ctx.body.provider : null,
    secondOpinions: Array.isArray(ctx.body?.secondOpinions) ? ctx.body.secondOpinions : null,
    isPublic: true,
  });
  return json(200, { shareId: sid });
}

async function getAnalysis(ctx) {
  const sid = String(ctx.query?.shareId || "");
  if (!sid) return err(400, "Missing shareId.");
  const db = getDb();
  const rows = await db
    .select({ result: analyses.result, provider: analyses.provider, secondOpinions: analyses.secondOpinions, isPublic: analyses.isPublic, createdAt: analyses.createdAt })
    .from(analyses)
    .where(eq(analyses.shareId, sid))
    .limit(1);
  const a = rows[0];
  if (!a || !a.isPublic) return err(404, "Analysis not found.");
  return json(200, { result: a.result, provider: a.provider, secondOpinions: a.secondOpinions, createdAt: a.createdAt });
}
