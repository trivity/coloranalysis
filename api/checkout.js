// Vercel function: POST creates a Stripe Checkout session; GET ?session_id=…
// verifies a completed checkout and returns the one-scan access token.
import { createCheckout, verifyCheckout } from "../src/server/checkout.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const out = await verifyCheckout(req.query.session_id);
      return res.status(200).json(out);
    }
    if (req.method === "POST") {
      const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const origin = host ? `${proto}://${host}` : undefined;
      const out = await createCheckout({ origin });
      return res.status(200).json(out);
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (e) {
    console.error("checkout error:", e);
    return res.status(500).json({ error: e.message || "Checkout failed." });
  }
}
