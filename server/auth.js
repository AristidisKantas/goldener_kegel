// Admin authentication: one owner password (env var) -> signed, HttpOnly session cookie.
import crypto from "node:crypto";

const COOKIE = "gk_admin";
const SESSION_SECONDS = 12 * 60 * 60;

const sha256 = (value) => crypto.createHash("sha256").update(value).digest();

export function passwordMatches(input, expected) {
  if (typeof input !== "string" || !expected) return false;
  return crypto.timingSafeEqual(sha256(input), sha256(expected));
}

function sign(payload, secret) {
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionValue(secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(now / 1000) + SESSION_SECONDS })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function sessionIsValid(value, secret, now = Date.now()) {
  if (typeof value !== "string" || !secret) return false;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload, secret);
  if (signature.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return Number.isFinite(exp) && exp * 1000 > now;
  } catch {
    return false;
  }
}

export function readCookie(req, name = COOKIE) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function setSessionCookie(res, cfg) {
  const secure = cfg.isProduction || cfg.publicUrl.startsWith("https://");
  res.append(
    "Set-Cookie",
    `${COOKIE}=${encodeURIComponent(createSessionValue(cfg.sessionSecret))}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure ? "; Secure" : ""}`
  );
}

export function clearSessionCookie(res, cfg) {
  const secure = cfg.isProduction || cfg.publicUrl.startsWith("https://");
  res.append(
    "Set-Cookie",
    `${COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`
  );
}

// Express middleware: only logged-in admins pass; state-changing requests need the custom header
// (a second CSRF defence on top of SameSite=Strict).
export function requireAdmin(cfg) {
  return (req, res, next) => {
    if (!sessionIsValid(readCookie(req), cfg.sessionSecret)) {
      return res.status(401).json({ error: "unauthorized" });
    }
    if (!["GET", "HEAD"].includes(req.method) && req.get("x-requested-with") !== "gk-admin") {
      return res.status(403).json({ error: "forbidden" });
    }
    next();
  };
}

// Tiny in-memory login throttle (per IP): 8 attempts per 10 minutes.
export function createLoginLimiter({ max = 8, windowMs = 10 * 60 * 1000 } = {}) {
  const hits = new Map();
  return {
    check(ip, now = Date.now()) {
      const entry = hits.get(ip);
      if (!entry || entry.reset < now) {
        hits.set(ip, { count: 1, reset: now + windowMs });
        return true;
      }
      entry.count += 1;
      return entry.count <= max;
    },
    reset(ip) {
      hits.delete(ip);
    },
  };
}
