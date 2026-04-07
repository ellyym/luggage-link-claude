const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'luggage_link.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema ───────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    email             TEXT UNIQUE NOT NULL,
    password_hash     TEXT NOT NULL,
    avatar_initials   TEXT NOT NULL,
    avatar_color      TEXT NOT NULL DEFAULT '#1a3c5e',
    bio               TEXT,
    is_verified       INTEGER NOT NULL DEFAULT 0,
    rating            REAL NOT NULL DEFAULT 0,
    review_count      INTEGER NOT NULL DEFAULT 0,
    total_trips       INTEGER NOT NULL DEFAULT 0,
    total_sends       INTEGER NOT NULL DEFAULT 0,
    created_at        TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS listings (
    id            TEXT PRIMARY KEY,
    user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    from_city     TEXT NOT NULL,
    to_city       TEXT NOT NULL,
    travel_date   TEXT NOT NULL,
    available_kg  REAL NOT NULL,
    price_per_kg  REAL NOT NULL,
    description   TEXT,
    allowed_items TEXT NOT NULL DEFAULT '[]',
    is_active     INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id            TEXT PRIMARY KEY,
    listing_id    TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    sender_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    traveler_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kg_requested  REAL NOT NULL,
    item_desc     TEXT NOT NULL,
    total_price   REAL NOT NULL,
    platform_fee  REAL NOT NULL,
    status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK(status IN ('pending','accepted','in_transit','completed','cancelled')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id          TEXT PRIMARY KEY,
    booking_id  TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    sender_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id          TEXT PRIMARY KEY,
    booking_id  TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating      INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment     TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(booking_id, reviewer_id)
  );

  CREATE INDEX IF NOT EXISTS idx_listings_route ON listings(from_city, to_city, travel_date);
  CREATE INDEX IF NOT EXISTS idx_bookings_sender ON bookings(sender_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_traveler ON bookings(traveler_id);
  CREATE INDEX IF NOT EXISTS idx_messages_booking ON messages(booking_id, created_at);
`);

module.exports = db;
