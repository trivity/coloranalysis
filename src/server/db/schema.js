// Drizzle schema — real Postgres tables backing the admin dashboard.
// Phase 1 covers identity, orgs, roles, sessions, audit. Billing/subscription
// tables exist as real (initially empty) structures; they populate when Stripe
// is wired in a later phase.
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── Admin roles (platform-level RBAC) ───
export const adminRoles = pgTable("admin_roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  isSystem: boolean("is_system").notNull().default(false),
  permissions: jsonb("permissions").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Organizations / client accounts (multi-tenant) ───
export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    status: text("status").notNull().default("active"), // active | suspended | trial
    plan: text("plan").notNull().default("free"),
    seatsLimit: integer("seats_limit").notNull().default(5),
    ownerUserId: uuid("owner_user_id"),
    customDomain: text("custom_domain"),
    branding: jsonb("branding").notNull().default({}),
    renewalAt: timestamp("renewal_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => ({ slugIdx: uniqueIndex("orgs_slug_idx").on(t.slug) })
);

// ─── Users (SaaS end-users AND platform staff; staff have adminRoleId) ───
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    name: text("name"),
    status: text("status").notNull().default("active"), // active | suspended | invited
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    mfaRequired: boolean("mfa_required").notNull().default(false),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    adminRoleId: uuid("admin_role_id").references(() => adminRoles.id),
    notes: text("notes"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => ({ emailIdx: uniqueIndex("users_email_idx").on(t.email) })
);

// ─── Memberships (user ↔ org, with org-level role) ───
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    orgId: uuid("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"), // owner | admin | member
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniq: uniqueIndex("membership_user_org_idx").on(t.userId, t.orgId),
    orgIdx: index("membership_org_idx").on(t.orgId),
  })
);

// ─── Sessions (admin auth; also feeds active-session/login views) ───
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => ({
    tokenIdx: uniqueIndex("sessions_token_idx").on(t.tokenHash),
    userIdx: index("sessions_user_idx").on(t.userId),
  })
);

// ─── Login events (history + failed attempts) ───
export const loginEvents = pgTable(
  "login_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email"),
    success: boolean("success").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ createdIdx: index("login_events_created_idx").on(t.createdAt) })
);

// ─── Audit log (admin activity) ───
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").notNull().default({}),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ createdIdx: index("audit_created_idx").on(t.createdAt) })
);

// ─── Impersonation sessions (every impersonation logged) ───
export const impersonationSessions = pgTable("impersonation_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminUserId: uuid("admin_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetUserId: uuid("target_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

// ─── Saved analyses (customer history + public share links) ───
export const analyses = pgTable(
  "analyses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    shareId: text("share_id").notNull().unique(),
    result: jsonb("result").notNull(),
    provider: text("provider"),
    secondOpinions: jsonb("second_opinions"),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ userIdx: index("analyses_user_idx").on(t.userId) })
);

// ─── AI provider configuration (admin-managed; API keys stored encrypted) ───
export const aiProviders = pgTable("ai_providers", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull().unique(), // anthropic | openai | deepseek
  apiKeyEnc: text("api_key_enc"), // AES-256-GCM ciphertext; never returned to client
  model: text("model"),
  isActive: boolean("is_active").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Purchases (one-time $9.99 package via Stripe Checkout) ───
export const purchases = pgTable(
  "purchases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email"),
    stripeSessionId: text("stripe_session_id").unique(),
    amountCents: integer("amount_cents").notNull().default(999),
    currency: text("currency").notNull().default("usd"),
    status: text("status").notNull().default("pending"), // pending | paid | fulfilled
    accessToken: text("access_token").unique(), // grants one scan
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ tokenIdx: index("purchases_token_idx").on(t.accessToken) })
);

// ─── Subscriptions (real structure; empty until billing/Stripe is wired) ───
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  orgId: uuid("org_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  plan: text("plan").notNull(),
  status: text("status").notNull().default("trialing"), // trialing | active | past_due | canceled
  mrrCents: integer("mrr_cents").notNull().default(0),
  currency: text("currency").notNull().default("usd"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  currentPeriodEndsAt: timestamp("current_period_ends_at", { withTimezone: true }),
  canceledAt: timestamp("canceled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
