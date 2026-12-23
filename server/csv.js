// CSV export of bookings for the owner (opens correctly in Excel: UTF-8 with BOM, ";" separator).
const HEADERS = {
  de: [
    "Referenz", "Typ", "Status", "Datum", "Von", "Bis", "Bahn", "Name", "Telefon", "E-Mail",
    "Personen", "Anzahlung (€)", "Zahlung", "Zahlungsart", "Frist Anzahlung", "Hinweis Kunde",
    "Interne Notiz", "Quelle", "Achtung", "Angelegt am",
  ],
  en: [
    "Reference", "Type", "Status", "Date", "From", "To", "Alley", "Name", "Phone", "E-mail",
    "Guests", "Deposit (€)", "Payment", "Payment method", "Deposit deadline", "Customer note",
    "Internal note", "Source", "Attention", "Created",
  ],
};

const WORDS = {
  de: {
    booking: "Buchung", block: "Sperre",
    status: { pending_payment: "Anzahlung offen", confirmed: "Bestätigt", cancelled: "Storniert", expired: "Abgelaufen" },
    pay: { unpaid: "offen", paid: "erhalten", refunded: "erstattet" },
    source: { customer: "Online", admin: "Admin" },
    yes: "ja",
  },
  en: {
    booking: "Booking", block: "Block",
    status: { pending_payment: "Deposit pending", confirmed: "Confirmed", cancelled: "Cancelled", expired: "Expired" },
    pay: { unpaid: "pending", paid: "received", refunded: "refunded" },
    source: { customer: "Online", admin: "Admin" },
    yes: "yes",
  },
};

// Quote a cell; neutralise spreadsheet formulas ("=", "+", "-", "@", tab, CR at the start).
export function cell(value) {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// 9000 -> "90,00" (de) / "90.00" (en)
const amount = (cents, l) => {
  const n = ((cents ?? 0) / 100).toFixed(2);
  return l === "de" ? n.replace(".", ",") : n;
};

const iso = (v) => (v ? new Date(v).toISOString().slice(0, 16).replace("T", " ") : "");

export function bookingsToCsv(rows, lang = "de") {
  const l = lang === "en" ? "en" : "de";
  const w = WORDS[l];
  const lines = [HEADERS[l].map(cell).join(";")];
  for (const b of rows) {
    const isBlock = b.kind === "block";
    lines.push(
      [
        b.ref,
        isBlock ? w.block : w.booking,
        isBlock ? "" : w.status[b.status] ?? b.status,
        b.starts_at.slice(0, 10),
        b.starts_at.slice(11, 16),
        b.ends_at.slice(11, 16),
        b.lanes.join("+"),
        b.customer_name,
        b.customer_phone,
        b.customer_email,
        b.party_size,
        isBlock ? "" : amount(b.deposit_cents, l),
        isBlock ? "" : w.pay[b.payment_status] ?? b.payment_status,
        isBlock ? "" : b.payment_provider,
        b.status === "pending_payment" ? iso(b.hold_expires_at) : "",
        b.notes,
        b.admin_note,
        w.source[b.source] ?? b.source,
        b.needs_attention ? w.yes : "",
        iso(b.created_at),
      ]
        .map(cell)
        .join(";")
    );
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
