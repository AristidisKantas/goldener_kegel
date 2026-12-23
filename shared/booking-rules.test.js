import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  addMinutesLocal,
  isValidDate,
  isValidDateTime,
  isWeekend,
  minPartySize,
  normalizeLanes,
  slotRange,
  validateCustomerBooking,
  weekdayOf,
} from "./booking-rules.js";

const ctx = { nowLocal: "2030-06-05T12:00", maxDaysAhead: 120, minLeadMinutes: 120 };
const base = {
  date: "2030-06-10", // Monday
  slotIndex: 1,
  slotCount: 1,
  lanes: [1],
  name: "Max Mustermann",
  email: "max@example.com",
  phone: "+49 221 123456",
  partySize: 4,
  acceptTerms: true,
};

test("date helpers", () => {
  assert.equal(isValidDate("2030-02-30"), false);
  assert.equal(isValidDate("2030-02-28"), true);
  assert.equal(isValidDateTime("2030-02-28T25:00"), false);
  assert.equal(addDays("2030-12-31", 1), "2031-01-01");
  assert.equal(weekdayOf("2030-06-14"), 5); // Friday
  assert.equal(isWeekend("2030-06-14"), true);
  assert.equal(isWeekend("2030-06-16"), false); // Sunday has no minimum
  assert.equal(minPartySize("2030-06-15"), 8); // Saturday
  assert.equal(addMinutesLocal("2030-06-05T23:30", 60), "2030-06-06T00:30");
});

test("slot ranges, last slot ends at midnight of the next day", () => {
  assert.deepEqual(slotRange("2030-06-10", 0, 1), { startsAt: "2030-06-10T16:00", endsAt: "2030-06-10T18:00" });
  assert.deepEqual(slotRange("2030-06-10", 2, 2), { startsAt: "2030-06-10T20:00", endsAt: "2030-06-11T00:00" });
  assert.equal(slotRange("2030-06-10", 3, 2), null);
});

test("lanes are normalised", () => {
  assert.deepEqual(normalizeLanes([2, 1, 2]), [1, 2]);
  assert.equal(normalizeLanes([3]), null);
  assert.equal(normalizeLanes([]), null);
});

test("valid customer booking passes", () => {
  const r = validateCustomerBooking(base, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.value.startsAt, "2030-06-10T18:00");
  assert.equal(r.value.endsAt, "2030-06-10T20:00");
});

test("weekend needs at least 8 bowlers, weekdays do not", () => {
  const sat = { ...base, date: "2030-06-15" };
  assert.equal(validateCustomerBooking({ ...sat, partySize: 7 }, ctx).errors.partySize, "weekendMin");
  assert.equal(validateCustomerBooking({ ...sat, partySize: 8 }, ctx).ok, true);
  assert.equal(validateCustomerBooking({ ...base, partySize: 1 }, ctx).ok, true);
});

test("at most 2 consecutive slots, inside the evening", () => {
  assert.equal(validateCustomerBooking({ ...base, slotCount: 3 }, ctx).ok, false);
  assert.equal(validateCustomerBooking({ ...base, slotIndex: 3, slotCount: 2 }, ctx).ok, false);
  assert.equal(validateCustomerBooking({ ...base, slotIndex: 2, slotCount: 2 }, ctx).ok, true);
});

test("lead time and horizon", () => {
  const soon = { ...base, date: "2030-06-05", slotIndex: 0 }; // starts 16:00, now 12:00 + 2h lead = 14:00 -> ok
  assert.equal(validateCustomerBooking(soon, ctx).ok, true);
  const tooSoon = validateCustomerBooking(soon, { ...ctx, nowLocal: "2030-06-05T15:00" });
  assert.equal(tooSoon.errors.date, "tooSoon");
  const far = validateCustomerBooking({ ...base, date: "2031-06-10" }, ctx);
  assert.equal(far.errors.date, "tooFar");
});

test("contact data and terms are required", () => {
  const r = validateCustomerBooking({ ...base, name: "", email: "x", phone: "1", acceptTerms: false }, ctx);
  assert.deepEqual(Object.keys(r.errors).sort(), ["acceptTerms", "email", "name", "phone"]);
});
