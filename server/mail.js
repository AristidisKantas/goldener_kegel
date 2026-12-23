// Optional e-mail notifications through Resend (https://resend.com). Best effort:
// failures are logged and never break a booking. Without RESEND_API_KEY nothing is sent.
import { formatPrice } from "../shared/booking-rules.js";

export async function sendMail(cfg, { to, subject, text }, { fetchImpl = fetch } = {}) {
  if (!cfg.resendApiKey || !cfg.mailFrom || !to) return false;
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: cfg.mailFrom, to: [to], subject, text }),
    });
    if (!res.ok) console.error(`[mail] Resend responded with ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error("[mail] failed:", err.message);
    return false;
  }
}

const fmtDate = (isoLocal) => {
  const [d, t] = isoLocal.split("T");
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y} ${t}`;
};

function describe(b) {
  return `${fmtDate(b.starts_at)} – ${b.ends_at.slice(11)} | Bahn ${b.lanes.join(" + ")} | ${b.party_size} Personen`;
}

export async function notifyBookingConfirmed(cfg, booking) {
  const en = booking.lang === "en";
  await sendMail(cfg, {
    to: booking.customer_email,
    subject: en ? `Your reservation ${booking.ref} is confirmed` : `Deine Reservierung ${booking.ref} ist bestätigt`,
    text: en
      ? `Hello ${booking.customer_name},\n\nyour bowling alley reservation at the Goldener Kegel is confirmed.\n\n${describe(booking)}\nReference: ${booking.ref}\n\nBalthasarstraße 53, 50670 Köln\nPhone: 0221 16943399\n`
      : `Hallo ${booking.customer_name},\n\ndeine Kegelbahn-Reservierung im Goldenen Kegel ist bestätigt.\n\n${describe(booking)}\nReferenz: ${booking.ref}\n\nBalthasarstraße 53, 50670 Köln\nTelefon: 0221 16943399\n`,
  });
}

export async function notifyBookingPending(cfg, booking) {
  const en = booking.lang === "en";
  await sendMail(cfg, {
    to: booking.customer_email,
    subject: en ? `Reservation request ${booking.ref}` : `Reservierungsanfrage ${booking.ref}`,
    text: en
      ? `Hello ${booking.customer_name},\n\nwe received your reservation request.\n\n${describe(booking)}\nReference: ${booking.ref}\n\nThe reservation becomes binding once the deposit of ${formatPrice(booking.deposit_cents)} has been paid: in cash at the Goldener Kegel within ${cfg.cashHoldDays} days (from 16:00).\n\nBalthasarstraße 53, 50670 Köln\n`
      : `Hallo ${booking.customer_name},\n\nwir haben deine Reservierungsanfrage erhalten.\n\n${describe(booking)}\nReferenz: ${booking.ref}\n\nVerbindlich wird die Reservierung mit der Anzahlung von ${formatPrice(booking.deposit_cents)}: in bar innerhalb von ${cfg.cashHoldDays} Tagen bei uns im Goldenen Kegel (ab 16:00 Uhr).\n\nBalthasarstraße 53, 50670 Köln\n`,
  });
}

export async function notifyOwner(cfg, subject, booking, extra = "") {
  await sendMail(cfg, {
    to: cfg.ownerEmail,
    subject,
    text: `${subject}\n\nReferenz: ${booking.ref}\nName: ${booking.customer_name}\nE-Mail: ${booking.customer_email}\nTelefon: ${booking.customer_phone}\n${describe(booking)}\nStatus: ${booking.status} / Zahlung: ${booking.payment_status}\nAnmerkung: ${booking.notes || "-"}\n${extra}`,
  });
}
