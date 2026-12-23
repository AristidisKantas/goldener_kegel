// Display helpers for booking pages.
export function formatDay(dateStr, lang) {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// "2030-06-10T18:00" -> "18:00"; end at next-day midnight -> "24:00"
export function formatRange({ startsAt, endsAt }) {
  const start = startsAt.slice(11, 16);
  let end = endsAt.slice(11, 16);
  if (end === "00:00" && endsAt.slice(0, 10) !== startsAt.slice(0, 10)) end = "24:00";
  return `${start}–${end}`;
}

// ISO timestamp -> "28.12., 16:00" in Cologne time
export function formatDateTime(iso, lang) {
  return new Date(iso).toLocaleString(lang === "en" ? "en-GB" : "de-DE", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
