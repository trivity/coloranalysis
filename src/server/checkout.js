// Stripe Checkout for the one-time $9.99 package. Uses the Stripe REST API via
// fetch (no SDK dependency). Requires STRIPE_SECRET_KEY (set once Stripe is
// connected via the Vercel Marketplace).
import crypto from "node:crypto";
import { getDb } from "./db/client.js";
import { purchases } from "./db/schema.js";
import { eq } from "drizzle-orm";

export const PACKAGE = { name: "Complete Color Analysis", amountCents: 999, currency: "usd" };

export async function createCheckout({ origin }) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { configured: false };

  const accessToken = crypto.randomBytes(24).toString("hex");
  const base = origin || process.env.PUBLIC_BASE_URL || "http://localhost:5173";

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("line_items[0][price_data][currency]", PACKAGE.currency);
  form.set("line_items[0][price_data][product_data][name]", PACKAGE.name);
  form.set("line_items[0][price_data][unit_amount]", String(PACKAGE.amountCents));
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", `${base}/scan?purchase={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${base}/?checkout=cancelled`);
  form.set("client_reference_id", accessToken);

  const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  const session = await resp.json();
  if (!resp.ok) {
    throw new Error(session?.error?.message || "Could not start checkout.");
  }

  await getDb().insert(purchases).values({
    stripeSessionId: session.id,
    amountCents: PACKAGE.amountCents,
    currency: PACKAGE.currency,
    status: "pending",
    accessToken,
  });

  return { configured: true, url: session.url };
}

// Verify a completed checkout by session id, mark the purchase paid, and return
// the one-scan access token so the client can redeem it.
export async function verifyCheckout(sessionId) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !sessionId) return { paid: false };
  const resp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  const session = await resp.json();
  if (!resp.ok) return { paid: false };
  const paid = session.payment_status === "paid";

  const db = getDb();
  const rows = await db.select().from(purchases).where(eq(purchases.stripeSessionId, session.id)).limit(1);
  const purchase = rows[0];
  if (!purchase) return { paid };

  if (paid && purchase.status === "pending") {
    const email = session.customer_details?.email || null;
    await db.update(purchases).set({ status: "paid", email }).where(eq(purchases.stripeSessionId, session.id));
    if (email) {
      const { sendReceiptEmail } = await import("./email.js");
      sendReceiptEmail(email, { amountCents: purchase.amountCents }).catch(() => {});
    }
  }
  return { paid, accessToken: paid ? purchase.accessToken : null };
}

// Check (without consuming) whether a token is paid and unused.
export async function isRedeemable(token) {
  if (!token) return false;
  const db = getDb();
  const rows = await db.select().from(purchases).where(eq(purchases.accessToken, token)).limit(1);
  const p = rows[0];
  return !!(p && p.status === "paid" && !p.usedAt);
}

// Redeem a paid, unused access token for one analysis. Returns true if valid.
export async function redeemAccessToken(token) {
  if (!token) return false;
  const db = getDb();
  const rows = await db.select().from(purchases).where(eq(purchases.accessToken, token)).limit(1);
  const p = rows[0];
  if (!p || p.status !== "paid" || p.usedAt) return false;
  await db.update(purchases).set({ status: "fulfilled", usedAt: new Date() }).where(eq(purchases.id, p.id));
  return true;
}
