// Reads all settings from environment variables (see docs/ONLINE-BOOKING.md).
import { DEFAULT_DEPOSIT_CENTS } from "../shared/booking-rules.js";

const bool = (value, fallback = false) => {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
};
const int = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

export function loadConfig(env = process.env) {
  const isProduction = env.NODE_ENV === "production";
  const cfg = {
    isProduction,
    port: int(env.PORT, 3000),
    host: env.HOST || "0.0.0.0", // use HOST=127.0.0.1 for local testing
    publicUrl: (env.PUBLIC_URL || "http://localhost:3000").replace(/\/+$/, ""),

    // Feature flags (all default to OFF). "online_booking" is the master switch.
    flagOnlineBooking: bool(env.ONLINE_BOOKING),
    flagAdmin: bool(env.ADMIN_ONLINE_BOOKING),
    flagCustomer: bool(env.CUSTOMER_ONLINE_BOOKING),

    databaseUrl: env.DATABASE_URL || "",
    databaseSsl: bool(env.DATABASE_SSL),
    pgliteDir: env.PGLITE_DIR || "", // local development only

    adminPassword: env.ADMIN_PASSWORD || "",
    sessionSecret: env.SESSION_SECRET || "",

    paymentProvider: (env.PAYMENT_PROVIDER || "cash").toLowerCase(), // cash | stripe | mock
    stripeSecretKey: env.STRIPE_SECRET_KEY || "",
    stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET || "",

    depositCents: int(env.DEPOSIT_CENTS, DEFAULT_DEPOSIT_CENTS),
    holdMinutes: Math.max(30, int(env.HOLD_MINUTES, 30)), // Stripe needs >= 30 minutes
    cashHoldDays: int(env.CASH_HOLD_DAYS, 5),
    maxDaysAhead: int(env.MAX_DAYS_AHEAD, 120),
    minLeadMinutes: int(env.MIN_LEAD_MINUTES, 120),

    resendApiKey: env.RESEND_API_KEY || "",
    mailFrom: env.MAIL_FROM || "",
    ownerEmail: env.OWNER_EMAIL || "",
  };

  // Problems that disable a feature (the website itself keeps working).
  const errors = { admin: [], customer: [], common: [] };

  if (cfg.flagOnlineBooking) {
    if (!cfg.databaseUrl && !(cfg.pgliteDir && !isProduction)) {
      errors.common.push("DATABASE_URL is not set");
    }
    if (!["cash", "stripe", "mock"].includes(cfg.paymentProvider)) {
      errors.customer.push(`PAYMENT_PROVIDER "${cfg.paymentProvider}" is not supported`);
    }
    if (cfg.paymentProvider === "mock" && isProduction) {
      errors.customer.push("PAYMENT_PROVIDER=mock is not allowed in production");
    }
    if (cfg.paymentProvider === "stripe") {
      if (!cfg.stripeSecretKey) errors.customer.push("STRIPE_SECRET_KEY is not set");
      if (!cfg.stripeWebhookSecret) errors.customer.push("STRIPE_WEBHOOK_SECRET is not set");
    }
    if (cfg.flagAdmin) {
      if (cfg.adminPassword.length < 12) {
        errors.admin.push("ADMIN_PASSWORD must be at least 12 characters");
      }
      if (cfg.sessionSecret.length < 32) {
        errors.admin.push("SESSION_SECRET must be at least 32 characters");
      }
    }
  }

  const base = cfg.flagOnlineBooking && errors.common.length === 0;
  cfg.features = {
    onlineBooking: base,
    admin: base && cfg.flagAdmin && errors.admin.length === 0,
    customer: base && cfg.flagCustomer && errors.customer.length === 0,
  };
  cfg.errors = errors;
  return cfg;
}
