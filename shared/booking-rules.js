// Booking rules shared by the server and the browser (pure functions, no dependencies).
// All times are local wall-clock times of the venue (Europe/Berlin); no time zone maths needed
// because the venue only takes bookings between 16:00 and 02:00 local time.

export const TIMEZONE = "Europe/Berlin";
export const LANES = [1, 2];

// Fixed 2-hour slots (see "Unsere Kegelbahn-Bedingungen" on the website).
export const SLOTS = [
  { index: 0, start: "16:00", end: "18:00" },
  { index: 1, start: "18:00", end: "20:00" },
  { index: 2, start: "20:00", end: "22:00" },
  { index: 3, start: "22:00", end: "24:00" },
];

export const MAX_CONSECUTIVE_SLOTS = 2; // 2 slots in a row = 4 hours
export const MIN_PARTY_WEEKEND = 8; // Friday & Saturday: at least 8 bowlers
export const MAX_PARTY_SIZE = 30; // ASSUMPTION: confirm the real capacity with the owner
export const WEEKEND_WEEKDAYS = [5, 6]; // 0 = Sunday ... 5 = Friday, 6 = Saturday

export const DEFAULT_DEPOSIT_CENTS = 9000; // 90 € deposit per reservation
export const PRICE_PER_LANE_HOUR_CENTS = 2000; // info only, paid on site
export const MIN_SPEND_PER_LANE_2H_CENTS = 5000; // info only, paid on site

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function isValidDate(str) {
  if (typeof str !== "string" || !DATE_RE.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

export function isValidDateTime(str) {
  if (typeof str !== "string" || !DATETIME_RE.test(str)) return false;
  if (!isValidDate(str.slice(0, 10))) return false;
  const h = Number(str.slice(11, 13));
  const m = Number(str.slice(14, 16));
  return h <= 23 && m <= 59;
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// 0 = Sunday ... 6 = Saturday
export function weekdayOf(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

export function isWeekend(dateStr) {
  return WEEKEND_WEEKDAYS.includes(weekdayOf(dateStr));
}

export function minPartySize(dateStr) {
  return isWeekend(dateStr) ? MIN_PARTY_WEEKEND : 1;
}

// "now" in the venue's time zone as "YYYY-MM-DDTHH:MM"
export function berlinNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function addMinutesLocal(dateTimeStr, minutes) {
  const d = new Date(`${dateTimeStr}:00Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutes);
  return d.toISOString().slice(0, 16);
}

// Start/end of `count` consecutive slots beginning at slot `startIndex` on `dateStr`.
export function slotRange(dateStr, startIndex, count = 1) {
  const first = SLOTS[startIndex];
  const last = SLOTS[startIndex + count - 1];
  if (!first || !last || count < 1) return null;
  const startsAt = `${dateStr}T${first.start}`;
  const endsAt =
    last.end === "24:00" ? `${addDays(dateStr, 1)}T00:00` : `${dateStr}T${last.end}`;
  return { startsAt, endsAt };
}

export function formatPrice(cents) {
  return `${(cents / 100).toLocaleString("de-DE", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s()/.-]{5,29}$/;

export function normalizeLanes(lanes) {
  if (!Array.isArray(lanes)) return null;
  const nums = [...new Set(lanes.map(Number))].sort();
  if (nums.length === 0 || nums.some((n) => !LANES.includes(n))) return null;
  return nums;
}

// Validates the data a customer submits. Returns { ok, errors, value }.
// `errors` maps field -> error code (translated in the UI).
export function validateCustomerBooking(input, { nowLocal, maxDaysAhead, minLeadMinutes }) {
  const errors = {};
  const value = {};

  if (!isValidDate(input?.date)) errors.date = "invalid";
  const slotIndex = Number(input?.slotIndex);
  const slotCount = Number(input?.slotCount);
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= SLOTS.length)
    errors.slot = "invalid";
  if (
    !Number.isInteger(slotCount) ||
    slotCount < 1 ||
    slotCount > MAX_CONSECUTIVE_SLOTS ||
    slotIndex + slotCount > SLOTS.length
  )
    errors.slot = "invalid";

  const lanes = normalizeLanes(input?.lanes);
  if (!lanes) errors.lanes = "invalid";

  const name = String(input?.name ?? "").trim();
  if (name.length < 2 || name.length > 100) errors.name = "invalid";
  const email = String(input?.email ?? "").trim();
  if (!EMAIL_RE.test(email) || email.length > 200) errors.email = "invalid";
  const phone = String(input?.phone ?? "").trim();
  if (!PHONE_RE.test(phone)) errors.phone = "invalid";
  const notes = String(input?.notes ?? "").trim();
  if (notes.length > 500) errors.notes = "tooLong";
  const lang = input?.lang === "en" ? "en" : "de";

  const party = Number(input?.partySize);
  if (!Number.isInteger(party) || party < 1 || party > MAX_PARTY_SIZE) {
    errors.partySize = "invalid";
  }
  if (input?.acceptTerms !== true) errors.acceptTerms = "required";

  if (!errors.date && !errors.slot) {
    const range = slotRange(input.date, slotIndex, slotCount);
    const earliest = addMinutesLocal(nowLocal, minLeadMinutes);
    if (range.startsAt < earliest) errors.date = "tooSoon";
    if (input.date > addDays(nowLocal.slice(0, 10), maxDaysAhead)) errors.date = "tooFar";
    if (!errors.partySize && party < minPartySize(input.date)) errors.partySize = "weekendMin";
    Object.assign(value, range);
  }

  if (Object.keys(errors).length) return { ok: false, errors, value: null };
  return {
    ok: true,
    errors,
    value: {
      ...value,
      lanes,
      name,
      email,
      phone,
      notes,
      lang,
      partySize: party,
    },
  };
}
