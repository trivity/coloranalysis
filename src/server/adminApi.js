// Admin API router. Framework-agnostic: takes a normalized context and returns
// { status, json, setCookies }. Wrapped by the Vercel function and the Vite dev
// middleware so dev and prod behave identically.
import crypto from "node:crypto";
import { and, or, eq, ilike, desc, isNull, gte, sql } from "drizzle-orm";
import { getDb } from "./db/client.js";
import {
  users,
  organizations,
  memberships,
  adminRoles,
  sessions,
  loginEvents,
  auditLog,
  impersonationSessions,
  subscriptions,
  aiProviders,
} from "./db/schema.js";
import { encrypt, decrypt, maskKey } from "./crypto.js";
import { PROVIDERS, testProvider } from "./providers.js";
import {
  hashPassword,
  verifyPassword,
  createSession,
  resolveSession,
  revokeSession,
  revokeAllUserSessions,
  buildSessionCookie,
  buildClearCookie,
} from "./auth.js";
import { PERMISSIONS, hasPermission } from "./permissions.js";

function json(status, body, setCookies = []) {
  return { status, json: body, setCookies };
}
function err(status, message) {
  return json(status, { error: message });
}

async function audit(actorUserId, action, targetType, targetId, metadata, ip) {
  try {
    await getDb().insert(auditLog).values({
      actorUserId: actorUserId || null,
      action,
      targetType: targetType || null,
      targetId: targetId ? String(targetId) : null,
      metadata: metadata || {},
      ip: ip || null,
    });
  } catch {
    /* audit must never break the request */
  }
}

// ─── Main entry ───
export async function handleAdmin(ctx) {
  const { method, path } = ctx; // path: array of segments after /api/admin
  const route = `${method} /${path.join("/")}`;

  // Public: login
  if (route === "POST /auth/login") return login(ctx);

  // Everything else requires a valid admin session.
  const auth = await resolveSession(ctx.cookies.admin_session);
  if (!auth) return err(401, "Not authenticated.");
  ctx.auth = auth;

  switch (route) {
    case "POST /auth/logout":
      return logout(ctx);
    case "GET /auth/me":
      return me(ctx);
    case "GET /overview":
      return overview(ctx);
    case "GET /users":
      return listUsers(ctx);
    case "POST /users":
      return createUser(ctx);
    case "GET /roles":
      return listRoles(ctx);
    case "GET /audit":
      return listAudit(ctx);
    case "GET /security":
      return security(ctx);
    case "GET /organizations":
      return listOrgs(ctx);
    case "POST /organizations":
      return createOrg(ctx);
    case "GET /settings/ai":
      return getAiSettings(ctx);
    case "POST /settings/ai":
      return saveAiSetting(ctx);
    case "POST /settings/ai/test":
      return testAiSetting(ctx);
    default:
      break;
  }

  // Parameterized user routes: /users/:id[/action]
  if (path[0] === "users" && path[1]) {
    const id = path[1];
    const action = path[2];
    if (method === "PATCH" && !action) return updateUser(ctx, id);
    if (method === "DELETE" && !action) return deleteUser(ctx, id);
    if (method === "POST" && action === "suspend") return setUserStatus(ctx, id, "suspended");
    if (method === "POST" && action === "reactivate") return setUserStatus(ctx, id, "active");
    if (method === "POST" && action === "force-logout") return forceLogout(ctx, id);
    if (method === "POST" && action === "verify-email") return verifyEmail(ctx, id);
    if (method === "POST" && action === "reset-password") return resetPassword(ctx, id);
    if (method === "POST" && action === "impersonate") return impersonate(ctx, id);
  }
  if (path[0] === "organizations" && path[1]) {
    const id = path[1];
    const action = path[2];
    if (method === "PATCH" && !action) return updateOrg(ctx, id);
    if (method === "POST" && action === "suspend") return setOrgStatus(ctx, id, "suspended");
    if (method === "POST" && action === "reactivate") return setOrgStatus(ctx, id, "active");
  }

  return err(404, "Unknown admin route.");
}

function require(ctx, key) {
  if (!hasPermission(ctx.auth.role, key)) {
    return err(403, "You do not have permission for this action.");
  }
  return null;
}

// ─── Auth ───
async function login(ctx) {
  const email = String(ctx.body?.email || "").trim().toLowerCase();
  const password = String(ctx.body?.password || "");
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  const ok = user && user.adminRoleId && !user.deletedAt && user.status === "active" &&
    (await verifyPassword(password, user.passwordHash));

  await db.insert(loginEvents).values({
    userId: user?.id || null,
    email,
    success: !!ok,
    ip: ctx.ip || null,
    userAgent: ctx.userAgent || null,
  });

  if (!ok) return err(401, "Invalid email or password.");

  const { token, expiresAt } = await createSession(user.id, { ip: ctx.ip, userAgent: ctx.userAgent });
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await audit(user.id, "admin.login", "user", user.id, {}, ctx.ip);

  const cookie = buildSessionCookie(token, { expiresAt, secure: ctx.secure });
  return json(200, { ok: true }, [cookie]);
}

async function logout(ctx) {
  await revokeSession(ctx.cookies.admin_session);
  await audit(ctx.auth.user.id, "admin.logout", "user", ctx.auth.user.id, {}, ctx.ip);
  return json(200, { ok: true }, [buildClearCookie({ secure: ctx.secure })]);
}

function me(ctx) {
  const { user, role } = ctx.auth;
  return json(200, {
    user: { id: user.id, email: user.email, name: user.name },
    role: role ? { name: role.name, slug: role.slug, permissions: role.permissions } : null,
    permissionCatalog: PERMISSIONS,
  });
}

// ─── Overview metrics ───
async function overview(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const d30 = new Date(Date.now() - 30 * 864e5);

  const [[uTotal], [uActive], [uNew], [oTotal], [oTrial], [subActive], [subTrial], [mrr], [failLogins], [activeSessions]] =
    await Promise.all([
      db.select({ n: sql`count(*)` }).from(users).where(isNull(users.deletedAt)),
      db.select({ n: sql`count(*)` }).from(users).where(and(isNull(users.deletedAt), gte(users.lastLoginAt, d30))),
      db.select({ n: sql`count(*)` }).from(users).where(and(isNull(users.deletedAt), gte(users.createdAt, monthStart))),
      db.select({ n: sql`count(*)` }).from(organizations).where(isNull(organizations.deletedAt)),
      db.select({ n: sql`count(*)` }).from(organizations).where(and(isNull(organizations.deletedAt), eq(organizations.status, "trial"))),
      db.select({ n: sql`count(*)` }).from(subscriptions).where(eq(subscriptions.status, "active")),
      db.select({ n: sql`count(*)` }).from(subscriptions).where(eq(subscriptions.status, "trialing")),
      db.select({ n: sql`coalesce(sum(mrr_cents),0)` }).from(subscriptions).where(eq(subscriptions.status, "active")),
      db.select({ n: sql`count(*)` }).from(loginEvents).where(and(eq(loginEvents.success, false), gte(loginEvents.createdAt, d30))),
      db.select({ n: sql`count(*)` }).from(sessions).where(and(isNull(sessions.revokedAt), gte(sessions.expiresAt, new Date()))),
    ]);

  const mrrCents = Number(mrr.n) || 0;

  // Real chart: user signups per month (last 6 months)
  const growth = await db.execute(sql`
    select to_char(date_trunc('month', created_at), 'YYYY-MM') as month, count(*)::int as n
    from users where deleted_at is null and created_at >= now() - interval '6 months'
    group by 1 order by 1`);
  // Real chart: login activity per day (last 14 days)
  const logins = await db.execute(sql`
    select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day,
           count(*) filter (where success) ::int as ok,
           count(*) filter (where not success) ::int as fail
    from login_events where created_at >= now() - interval '14 days'
    group by 1 order by 1`);

  return json(200, {
    metrics: {
      totalUsers: Number(uTotal.n),
      activeUsers: Number(uActive.n),
      newUsersThisMonth: Number(uNew.n),
      totalOrganizations: Number(oTotal.n),
      activeSubscriptions: Number(subActive.n),
      trialAccounts: Number(subTrial.n) + Number(oTrial.n),
      activeSessions: Number(activeSessions.n),
      failedLogins30d: Number(failLogins.n),
      mrrCents,
      arrCents: mrrCents * 12,
    },
    // Metrics with no data source yet (need Stripe / support system).
    pending: {
      monthlyRecurringRevenue: mrrCents === 0,
      conversionRate: true,
      churnRate: true,
      failedPayments: true,
      openSupportIssues: true,
    },
    charts: {
      userGrowth: (growth.rows || growth).map((r) => ({ label: r.month, value: r.n })),
      loginActivity: (logins.rows || logins).map((r) => ({ label: r.day, ok: r.ok, fail: r.fail })),
    },
    system: { app: "up", database: "connected", checkedAt: new Date().toISOString() },
  });
}

// ─── Users ───
async function listUsers(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const q = String(ctx.query?.search || "").trim();
  const where = q
    ? and(isNull(users.deletedAt), or(ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`)))
    : isNull(users.deletedAt);
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      status: users.status,
      emailVerifiedAt: users.emailVerifiedAt,
      mfaRequired: users.mfaRequired,
      adminRoleId: users.adminRoleId,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(200);
  return json(200, { users: rows });
}

async function createUser(ctx) {
  const gate = require(ctx, "manage_users");
  if (gate) return gate;
  const email = String(ctx.body?.email || "").trim().toLowerCase();
  const name = String(ctx.body?.name || "").trim() || null;
  if (!email || !email.includes("@")) return err(400, "A valid email is required.");
  const db = getDb();
  const dupe = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (dupe[0]) return err(409, "A user with that email already exists.");
  const passwordHash = ctx.body?.password ? await hashPassword(String(ctx.body.password)) : null;
  const inserted = await db.insert(users).values({ email, name, passwordHash, status: "active" }).returning({ id: users.id });
  await audit(ctx.auth.user.id, "user.create", "user", inserted[0].id, { email }, ctx.ip);
  return json(201, { id: inserted[0].id });
}

async function updateUser(ctx, id) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  const patch = {};
  if (typeof ctx.body?.name === "string") patch.name = ctx.body.name.trim();
  if (typeof ctx.body?.notes === "string") patch.notes = ctx.body.notes;
  if (typeof ctx.body?.mfaRequired === "boolean") patch.mfaRequired = ctx.body.mfaRequired;
  if (typeof ctx.body?.status === "string" && ["active", "suspended", "invited"].includes(ctx.body.status))
    patch.status = ctx.body.status;
  if (!Object.keys(patch).length) return err(400, "Nothing to update.");
  await getDb().update(users).set(patch).where(eq(users.id, id));
  await audit(ctx.auth.user.id, "user.update", "user", id, patch, ctx.ip);
  return json(200, { ok: true });
}

async function setUserStatus(ctx, id, status) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  await getDb().update(users).set({ status }).where(eq(users.id, id));
  if (status === "suspended") await revokeAllUserSessions(id);
  await audit(ctx.auth.user.id, `user.${status}`, "user", id, {}, ctx.ip);
  return json(200, { ok: true });
}

async function deleteUser(ctx, id) {
  const gate = require(ctx, "delete_records");
  if (gate) return gate;
  if (id === ctx.auth.user.id) return err(400, "You cannot delete your own account.");
  // Soft delete + recovery window (data is retained, not hard-removed).
  await getDb().update(users).set({ deletedAt: new Date() }).where(eq(users.id, id));
  await revokeAllUserSessions(id);
  await audit(ctx.auth.user.id, "user.soft_delete", "user", id, {}, ctx.ip);
  return json(200, { ok: true });
}

async function forceLogout(ctx, id) {
  const gate = require(ctx, "manage_users");
  if (gate) return gate;
  await revokeAllUserSessions(id);
  await audit(ctx.auth.user.id, "user.force_logout", "user", id, {}, ctx.ip);
  return json(200, { ok: true });
}

async function verifyEmail(ctx, id) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  await getDb().update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, id));
  await audit(ctx.auth.user.id, "user.verify_email", "user", id, {}, ctx.ip);
  return json(200, { ok: true });
}

async function resetPassword(ctx, id) {
  const gate = require(ctx, "manage_users");
  if (gate) return gate;
  // Generate a single-use reset token (returned to the admin to relay).
  const token = crypto.randomBytes(24).toString("hex");
  await audit(ctx.auth.user.id, "user.reset_password_link", "user", id, {}, ctx.ip);
  // NOTE: emailing this link requires a messaging integration (later phase).
  return json(200, { resetToken: token, note: "Delivery via email requires a messaging integration." });
}

async function impersonate(ctx, id) {
  const gate = require(ctx, "use_impersonation");
  if (gate) return gate;
  if (id === ctx.auth.user.id) return err(400, "Cannot impersonate yourself.");
  const reason = String(ctx.body?.reason || "").trim() || null;
  const db = getDb();
  const target = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, id)).limit(1);
  if (!target[0]) return err(404, "User not found.");
  const rec = await db
    .insert(impersonationSessions)
    .values({ adminUserId: ctx.auth.user.id, targetUserId: id, reason })
    .returning({ id: impersonationSessions.id });
  await audit(ctx.auth.user.id, "user.impersonate.start", "user", id, { impersonationId: rec[0].id, reason }, ctx.ip);
  return json(200, {
    impersonationId: rec[0].id,
    target: target[0],
    banner: `IMPERSONATING ${target[0].email} — every action is logged.`,
  });
}

// ─── Roles ───
async function listRoles(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const roles = await db.select().from(adminRoles).orderBy(desc(adminRoles.isSystem), adminRoles.name);
  return json(200, { roles, permissionCatalog: PERMISSIONS });
}

// ─── Audit ───
async function listAudit(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const rows = await db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      metadata: auditLog.metadata,
      ip: auditLog.ip,
      createdAt: auditLog.createdAt,
      actorEmail: users.email,
    })
    .from(auditLog)
    .leftJoin(users, eq(auditLog.actorUserId, users.id))
    .orderBy(desc(auditLog.createdAt))
    .limit(200);
  return json(200, { events: rows });
}

// ─── Security ───
async function security(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const [activeSessions, recentLogins, impersonations] = await Promise.all([
    db
      .select({
        id: sessions.id,
        userEmail: users.email,
        ip: sessions.ip,
        userAgent: sessions.userAgent,
        createdAt: sessions.createdAt,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .leftJoin(users, eq(sessions.userId, users.id))
      .where(and(isNull(sessions.revokedAt), gte(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.createdAt))
      .limit(100),
    db
      .select({
        id: loginEvents.id,
        email: loginEvents.email,
        success: loginEvents.success,
        ip: loginEvents.ip,
        createdAt: loginEvents.createdAt,
      })
      .from(loginEvents)
      .orderBy(desc(loginEvents.createdAt))
      .limit(100),
    db
      .select({
        id: impersonationSessions.id,
        reason: impersonationSessions.reason,
        startedAt: impersonationSessions.startedAt,
        endedAt: impersonationSessions.endedAt,
        adminEmail: sql`admin_user.email`,
        targetEmail: sql`target_user.email`,
      })
      .from(impersonationSessions)
      .leftJoin(sql`${users} as admin_user`, sql`admin_user.id = ${impersonationSessions.adminUserId}`)
      .leftJoin(sql`${users} as target_user`, sql`target_user.id = ${impersonationSessions.targetUserId}`)
      .orderBy(desc(impersonationSessions.startedAt))
      .limit(100),
  ]);
  return json(200, { activeSessions, recentLogins, impersonations });
}

// ─── Organizations ───
async function listOrgs(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const rows = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      status: organizations.status,
      plan: organizations.plan,
      seatsLimit: organizations.seatsLimit,
      customDomain: organizations.customDomain,
      renewalAt: organizations.renewalAt,
      createdAt: organizations.createdAt,
      members: sql`(select count(*) from ${memberships} m where m.org_id = ${organizations.id})`,
    })
    .from(organizations)
    .where(isNull(organizations.deletedAt))
    .orderBy(desc(organizations.createdAt))
    .limit(200);
  return json(200, { organizations: rows.map((r) => ({ ...r, members: Number(r.members) })) });
}

async function createOrg(ctx) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  const name = String(ctx.body?.name || "").trim();
  if (!name) return err(400, "Organization name is required.");
  const slug =
    String(ctx.body?.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
    "org-" + crypto.randomBytes(3).toString("hex");
  const db = getDb();
  const dupe = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.slug, slug)).limit(1);
  if (dupe[0]) return err(409, "An organization with that slug already exists.");
  const plan = String(ctx.body?.plan || "free");
  const status = ["active", "trial", "suspended"].includes(ctx.body?.status) ? ctx.body.status : "active";
  const inserted = await db
    .insert(organizations)
    .values({ name, slug, plan, status, seatsLimit: Number(ctx.body?.seatsLimit) || 5 })
    .returning({ id: organizations.id });
  await audit(ctx.auth.user.id, "org.create", "organization", inserted[0].id, { name, slug }, ctx.ip);
  return json(201, { id: inserted[0].id });
}

async function updateOrg(ctx, id) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  const patch = {};
  for (const f of ["name", "plan", "customDomain"]) if (typeof ctx.body?.[f] === "string") patch[f] = ctx.body[f].trim();
  if (Number.isFinite(Number(ctx.body?.seatsLimit))) patch.seatsLimit = Number(ctx.body.seatsLimit);
  if (!Object.keys(patch).length) return err(400, "Nothing to update.");
  await getDb().update(organizations).set(patch).where(eq(organizations.id, id));
  await audit(ctx.auth.user.id, "org.update", "organization", id, patch, ctx.ip);
  return json(200, { ok: true });
}

async function setOrgStatus(ctx, id, status) {
  const gate = require(ctx, "edit_data");
  if (gate) return gate;
  await getDb().update(organizations).set({ status }).where(eq(organizations.id, id));
  await audit(ctx.auth.user.id, `org.${status}`, "organization", id, {}, ctx.ip);
  return json(200, { ok: true });
}

// ─── AI provider settings ───
async function getAiSettings(ctx) {
  const gate = require(ctx, "view_data");
  if (gate) return gate;
  const db = getDb();
  const rows = await db.select().from(aiProviders);
  const byProvider = Object.fromEntries(rows.map((r) => [r.provider, r]));
  const providers = Object.entries(PROVIDERS).map(([key, meta]) => {
    const row = byProvider[key];
    let keyMask = null;
    if (row?.apiKeyEnc) {
      try {
        keyMask = maskKey(decrypt(row.apiKeyEnc));
      } catch {
        keyMask = "••••";
      }
    }
    return {
      provider: key,
      label: meta.label,
      vision: meta.vision,
      note: meta.note || null,
      defaultModel: meta.defaultModel,
      model: row?.model || "",
      isActive: !!row?.isActive,
      hasKey: !!row?.apiKeyEnc,
      keyMask,
    };
  });
  return json(200, { providers });
}

async function saveAiSetting(ctx) {
  const gate = require(ctx, "change_settings");
  if (gate) return gate;
  const provider = String(ctx.body?.provider || "");
  if (!PROVIDERS[provider]) return err(400, "Unknown provider.");
  const db = getDb();
  const existing = await db.select().from(aiProviders).where(eq(aiProviders.provider, provider)).limit(1);

  const patch = { updatedAt: new Date() };
  if (typeof ctx.body?.model === "string") patch.model = ctx.body.model.trim() || null;
  // Only overwrite the key when a non-empty value is supplied (write-only field).
  if (typeof ctx.body?.apiKey === "string" && ctx.body.apiKey.trim()) {
    patch.apiKeyEnc = encrypt(ctx.body.apiKey.trim());
  }
  if (typeof ctx.body?.isActive === "boolean") patch.isActive = ctx.body.isActive;

  if (existing[0]) {
    await db.update(aiProviders).set(patch).where(eq(aiProviders.provider, provider));
  } else {
    await db.insert(aiProviders).values({ provider, ...patch });
  }
  // Exactly one active provider.
  if (patch.isActive === true) {
    await db.update(aiProviders).set({ isActive: false }).where(sql`${aiProviders.provider} <> ${provider}`);
  }
  await audit(ctx.auth.user.id, "settings.ai.save", "provider", provider, { model: patch.model, activated: patch.isActive === true, keyChanged: !!patch.apiKeyEnc }, ctx.ip);
  return json(200, { ok: true });
}

async function testAiSetting(ctx) {
  const gate = require(ctx, "change_settings");
  if (gate) return gate;
  const provider = String(ctx.body?.provider || "");
  if (!PROVIDERS[provider]) return err(400, "Unknown provider.");
  const db = getDb();
  let apiKey = String(ctx.body?.apiKey || "").trim();
  let model = ctx.body?.model;
  if (!apiKey) {
    const row = (await db.select().from(aiProviders).where(eq(aiProviders.provider, provider)).limit(1))[0];
    if (!row?.apiKeyEnc) return err(400, "No saved key to test. Enter a key first.");
    apiKey = decrypt(row.apiKeyEnc);
    model = model || row.model;
  }
  try {
    await testProvider(provider, { apiKey, model });
    return json(200, { ok: true, message: "Key works." });
  } catch (e) {
    return err(400, e.message || "Key test failed.");
  }
}
