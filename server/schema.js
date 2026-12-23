// Database migrations. Each entry runs once, in order; applied versions are stored in
// schema_migrations. Never edit an existing migration - add a new one.
export const MIGRATIONS = [
  {
    version: 1,
    sql: `
      CREATE TABLE bookings (
        id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        public_token    text NOT NULL UNIQUE,
        ref             text NOT NULL UNIQUE,
        kind            text NOT NULL DEFAULT 'booking' CHECK (kind IN ('booking', 'block')),
        status          text NOT NULL CHECK (status IN ('pending_payment', 'confirmed', 'cancelled', 'expired')),
        source          text NOT NULL CHECK (source IN ('customer', 'admin')),
        lang            text NOT NULL DEFAULT 'de',
        customer_name   text,
        customer_email  text,
        customer_phone  text,
        party_size      integer,
        notes           text,
        admin_note      text,
        starts_at       timestamp NOT NULL,
        ends_at         timestamp NOT NULL,
        deposit_cents   integer NOT NULL DEFAULT 0,
        payment_provider text,
        payment_status  text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
        stripe_session_id text,
        paid_at         timestamptz,
        needs_attention boolean NOT NULL DEFAULT false,
        hold_expires_at timestamptz,
        created_at      timestamptz NOT NULL DEFAULT now(),
        updated_at      timestamptz NOT NULL DEFAULT now(),
        CHECK (ends_at > starts_at)
      );
      CREATE INDEX bookings_starts_at_idx ON bookings (starts_at);
      CREATE INDEX bookings_status_idx ON bookings (status);
      CREATE INDEX bookings_stripe_session_idx ON bookings (stripe_session_id);

      -- One row per lane of a booking. The exclusion constraint makes double
      -- booking of a lane impossible, even with simultaneous requests.
      CREATE TABLE booking_lanes (
        booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        lane       smallint NOT NULL CHECK (lane IN (1, 2)),
        starts_at  timestamp NOT NULL,
        ends_at    timestamp NOT NULL,
        active     boolean NOT NULL DEFAULT true,
        PRIMARY KEY (booking_id, lane),
        CONSTRAINT booking_lanes_no_overlap
          EXCLUDE USING gist (lane WITH =, tsrange(starts_at, ends_at) WITH &&) WHERE (active)
      );
      CREATE INDEX booking_lanes_starts_at_idx ON booking_lanes (starts_at);
    `,
  },
  {
    version: 2,
    // Make existing rows consistent: confirmed <=> deposit received, pending_payment <=> not received.
    sql: `
      UPDATE bookings SET status = 'confirmed'
       WHERE kind = 'booking' AND status = 'pending_payment' AND payment_status = 'paid';
      UPDATE bookings SET status = 'pending_payment'
       WHERE kind = 'booking' AND status = 'confirmed' AND payment_status = 'unpaid';
    `,
  },
  {
    version: 3,
    // Owner-made bookings that wait for a deposit now also get a deposit period (5 days from
    // now for the ones that already exist), capped at the start of the booking.
    sql: `
      UPDATE bookings
         SET hold_expires_at = LEAST(now() + interval '5 days', (starts_at AT TIME ZONE 'Europe/Berlin'))
       WHERE kind = 'booking' AND status = 'pending_payment' AND hold_expires_at IS NULL;
    `,
  },
];
