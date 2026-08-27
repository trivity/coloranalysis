// Transactional email via Resend REST API. No-ops gracefully when unconfigured
// (RESEND_API_KEY / EMAIL_FROM not set) so nothing breaks before email is wired.
const FROM = process.env.EMAIL_FROM || "22 Palettes <onboarding@resend.dev>";

async function send({ to, subject, html }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return { sent: false, reason: "email not configured" };
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html }),
  });
  if (!resp.ok) {
    const t = await resp.text().catch(() => "");
    console.error("email send failed:", resp.status, t.slice(0, 200));
    return { sent: false, reason: `status ${resp.status}` };
  }
  return { sent: true };
}

const shell = (title, body) => `
  <div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;color:#2a2621">
    <h1 style="color:#a8743f;font-size:22px">22 Palettes</h1>
    <h2 style="font-size:18px">${title}</h2>
    ${body}
    <hr style="border:none;border-top:1px solid #ece4d7;margin:24px 0" />
    <p style="font-size:12px;color:#7c7568">A well-informed starting point — in-person draping remains the gold standard.</p>
  </div>`;

export function sendReceiptEmail(to, { amountCents = 999, shareUrl } = {}) {
  const amount = `$${(amountCents / 100).toFixed(2)}`;
  return send({
    to,
    subject: "Your Complete Color Analysis — receipt",
    html: shell(
      "Thank you for your purchase",
      `<p>Your <strong>Complete Color Analysis</strong> (${amount}) is confirmed.</p>
       ${shareUrl ? `<p><a href="${shareUrl}" style="color:#a8743f">View your results →</a></p>` : ""}
       <p>Upload your photos anytime to run your analysis.</p>`
    ),
  });
}

export function sendReportEmail(to, { paletteName, shareUrl } = {}) {
  return send({
    to,
    subject: `Your color palette: ${paletteName}`,
    html: shell(
      `You're a ${paletteName}`,
      `<p>Your personalized color report is ready.</p>
       ${shareUrl ? `<p><a href="${shareUrl}" style="color:#a8743f">Open your full report →</a></p>` : ""}`
    ),
  });
}
