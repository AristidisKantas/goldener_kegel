// Deposit payment providers:
//   cash   - deposit is paid in cash at the venue; the owner marks it as paid in the admin area
//   stripe - Stripe Checkout (hosted payment page), confirmed by a signed webhook
//   mock   - local testing only (never in production)
// Stripe is called through its plain REST API, so no SDK dependency is needed.
import crypto from "node:crypto";

const STRIPE_API = "https://api.stripe.com/v1";

// Creates the payment step for a new pending booking.
// Returns { type: 'cash' } or { type: 'redirect', url, sessionId? }.
export async function startPayment(cfg, booking, { fetchImpl = fetch } = {}) {
  if (cfg.paymentProvider === "cash") return { type: "cash" };

  if (cfg.paymentProvider === "mock") {
    return {
      type: "redirect",
      url: `${cfg.publicUrl}/api/dev/mock-pay?token=${encodeURIComponent(booking.public_token)}`,
    };
  }

  // Stripe Checkout
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("client_reference_id", booking.id);
  body.set("customer_email", booking.customer_email);
  body.set("locale", booking.lang === "en" ? "en" : "de");
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", "eur");
  body.set("line_items[0][price_data][unit_amount]", String(booking.deposit_cents));
  body.set(
    "line_items[0][price_data][product_data][name]",
    booking.lang === "en"
      ? `Deposit bowling alley ${booking.ref}`
      : `Anzahlung Kegelbahn ${booking.ref}`
  );
  body.set("metadata[booking_id]", booking.id);
  body.set("metadata[ref]", booking.ref);
  body.set("payment_intent_data[metadata][booking_id]", booking.id);
  body.set("payment_intent_data[metadata][ref]", booking.ref);
  body.set("expires_at", String(Math.floor(Date.now() / 1000) + cfg.holdMinutes * 60));
  body.set(
    "success_url",
    `${cfg.publicUrl}/buchen/danke?token=${encodeURIComponent(booking.public_token)}`
  );
  body.set("cancel_url", `${cfg.publicUrl}/buchen?abgebrochen=1`);

  const res = await fetchImpl(`${STRIPE_API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `checkout-${booking.id}`,
    },
    body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    const message = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Stripe checkout session failed: ${message}`);
  }
  return { type: "redirect", url: data.url, sessionId: data.id };
}

// Verifies the "Stripe-Signature" header of a webhook (see Stripe docs, "Verify signatures").
export function verifyStripeSignature(rawBody, header, secret, { toleranceSeconds = 300, now = Date.now() } = {}) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    })
  );
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(now / 1000 - timestamp) > toleranceSeconds) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${parts.t}.`)
    .update(rawBody)
    .digest("hex");
  // The header can carry several v1 signatures (secret rotation).
  return header
    .split(",")
    .map((kv) => kv.trim())
    .filter((kv) => kv.startsWith("v1="))
    .some((kv) => {
      const sig = kv.slice(3);
      return (
        sig.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
      );
    });
}
