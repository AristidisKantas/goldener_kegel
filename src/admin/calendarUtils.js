import { SLOTS, addDays, slotRange } from "../../shared/booking-rules.js";

export const isActive = (b) => b.status !== "cancelled" && b.status !== "expired";

// Monday of the week containing the given date ("YYYY-MM-DD")
export function weekStart(dateStr) {
  const wd = new Date(`${dateStr}T12:00:00`).getDay(); // 0 = Sunday
  return addDays(dateStr, -((wd + 6) % 7));
}

// The 6 weeks (42 days) shown for the month that contains `cursor` ("YYYY-MM-DD")
export function monthGrid(cursor) {
  const first = `${cursor.slice(0, 7)}-01`;
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

const overlaps = (b, range) => b.startsAt < range.endsAt && b.endsAt > range.startsAt;

// How many of the day's 8 alley-slots (4 slots x 2 alleys) are taken
export function occupancy(dayBookings, day) {
  let used = 0;
  for (const slot of SLOTS) {
    const range = slotRange(day, slot.index, 1);
    for (const lane of [1, 2]) {
      if (dayBookings.some((b) => b.lanes.includes(lane) && overlaps(b, range))) used += 1;
    }
  }
  return used;
}

