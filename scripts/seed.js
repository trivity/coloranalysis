// Idempotent seed: system roles + the bootstrap admin user.
// Run: npx dotenv -e .env.local -- node scripts/seed.js
// Credentials come from env (ADMIN_EMAIL / ADMIN_INITIAL_PASSWORD) so no
// plaintext password is ever written into source.
import { eq } from "drizzle-orm";
import { getDb } from "../src/server/db/client.js";
import { adminRoles, users, organizations, memberships } from "../src/server/db/schema.js";
import { SYSTEM_ROLES } from "../src/server/permissions.js";
import { hashPassword } from "../src/server/auth.js";

async function main() {
  const db = getDb();

  // 1) System roles (upsert by slug)
  const roleIdBySlug = {};
  for (const r of SYSTEM_ROLES) {
    const existing = await db.select().from(adminRoles).where(eq(adminRoles.slug, r.slug)).limit(1);
    if (existing[0]) {
      await db
        .update(adminRoles)
        .set({ name: r.name, permissions: r.permissions, isSystem: true })
        .where(eq(adminRoles.slug, r.slug));
      roleIdBySlug[r.slug] = existing[0].id;
    } else {
      const ins = await db
        .insert(adminRoles)
        .values({ name: r.name, slug: r.slug, isSystem: true, permissions: r.permissions })
        .returning({ id: adminRoles.id });
      roleIdBySlug[r.slug] = ins[0].id;
    }
  }
  console.log(`✓ ${SYSTEM_ROLES.length} system roles ready`);

  // 2) Bootstrap admin
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_INITIAL_PASSWORD || "";
  const name = process.env.ADMIN_NAME || "Admin";
  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_INITIAL_PASSWORD must be set to seed the admin.");
  }
  const passwordHash = await hashPassword(password);
  const superId = roleIdBySlug["super_admin"];

  const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
  let adminId;
  if (existingUser[0]) {
    await db
      .update(users)
      .set({ passwordHash, adminRoleId: superId, status: "active", name, emailVerifiedAt: new Date() })
      .where(eq(users.email, email));
    adminId = existingUser[0].id;
    console.log(`✓ admin updated: ${email}`);
  } else {
    const ins = await db
      .insert(users)
      .values({ email, name, passwordHash, adminRoleId: superId, status: "active", emailVerifiedAt: new Date() })
      .returning({ id: users.id });
    adminId = ins[0].id;
    console.log(`✓ admin created: ${email}`);
  }

  // 3) Platform organization owned by the admin (real first account)
  const slug = "global-color-analysis";
  const existingOrg = await db.select().from(organizations).where(eq(organizations.slug, slug)).limit(1);
  let orgId;
  if (existingOrg[0]) {
    orgId = existingOrg[0].id;
  } else {
    const ins = await db
      .insert(organizations)
      .values({ name: "Global Color Analysis", slug, plan: "enterprise", status: "active", seatsLimit: 50, ownerUserId: adminId })
      .returning({ id: organizations.id });
    orgId = ins[0].id;
    console.log("✓ platform organization created");
  }
  const existingMember = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, adminId))
    .limit(1);
  if (!existingMember[0]) {
    await db.insert(memberships).values({ userId: adminId, orgId, role: "owner" });
  }

  console.log("\nSeed complete. Log in at /admin");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  });
