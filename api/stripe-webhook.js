// Stripe webhook: robust, out-of-band fulfillment. Verifies the signature
// (STRIPE_WEBHOOK_SECRET), marks the purchase paid, and emails a receipt.
// Register this URL in the Stripe dashboard and set STRIPE_WEBHOOK_SECRET.
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "../src/server/db/client.js";
import { purchases } from "../src/server/db/schema.js";
import { sendReceiptEmail } from "../src/server/email.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return res.status(500).json({ error: "Webhook secret not configured." });

  const raw = await readRaw(req);
  const sig = req.headers["stripe-signature"] || "";
  if (!verify(raw, sig, secret)) {
    return res.status(400).json({ error: "Invalid signature." });
  }

  let event;
  try {
    event = JSON.parse(raw.toString("utf8"));
  } catch {
    return res.status(400).json({ error: "Invalid payload." });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const db = getDb();
      const rows = await db.select().from(purchases).where(eq(purchases.stripeSessionId, session.id)).limit(1);
      const purchase = rows[0];
      if (purchase && purchase.status === "pending") {
        const email = session.customer_details?.email || null;
        await db.update(purchases).set({ status: "paid", email }).where(eq(purchases.id, purchase.id));
        if (email) await sendReceiptEmail(email, { amountCents: purchase.amountCents });
      }
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    console.error("webhook handler error:", e);
    return res.status(500).json({ error: "Handler error." });
  }
}

function verify(raw, header, secret) {
  const parts = Object.fromEntries(String(header).split(",").map((p) => p.split("=")));
  const t = parts.t, v1 = parts.v1;
  if (!t || !v1) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${raw.toString("utf8")}`).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
  } catch {
    return false;
  }
}

async function readRaw(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}
