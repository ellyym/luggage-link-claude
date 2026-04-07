const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const PLATFORM_FEE_RATE = 0.1;

// GET /api/bookings — my bookings (as sender or traveler)
router.get('/', authenticate, (req, res) => {
  const { role = 'sender' } = req.query;
  const column = role === 'traveler' ? 'b.traveler_id' : 'b.sender_id';

  const bookings = db.prepare(`
    SELECT b.*,
      l.from_city, l.to_city, l.travel_date,
      sender.name   as sender_name,   sender.avatar_initials   as sender_initials,   sender.avatar_color   as sender_color,
      traveler.name as traveler_name, traveler.avatar_initials as traveler_initials, traveler.avatar_color as traveler_color
    FROM bookings b
    JOIN listings l  ON l.id  = b.listing_id
    JOIN users sender   ON sender.id   = b.sender_id
    JOIN users traveler ON traveler.id = b.traveler_id
    WHERE ${column} = ?
    ORDER BY b.created_at DESC
  `).all(req.user.id);

  res.json({ bookings });
});

// GET /api/bookings/:id
router.get('/:id', authenticate, (req, res) => {
  const booking = db.prepare(`
    SELECT b.*,
      l.from_city, l.to_city, l.travel_date, l.price_per_kg,
      sender.name   as sender_name,   sender.avatar_initials as sender_initials,
      traveler.name as traveler_name, traveler.avatar_initials as traveler_initials,
      traveler.rating, traveler.review_count, traveler.is_verified
    FROM bookings b
    JOIN listings l  ON l.id  = b.listing_id
    JOIN users sender   ON sender.id   = b.sender_id
    JOIN users traveler ON traveler.id = b.traveler_id
    WHERE b.id = ?
  `).get(req.params.id);

  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.sender_id !== req.user.id && booking.traveler_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const messages = db.prepare(`
    SELECT m.*, u.name as sender_name, u.avatar_initials, u.avatar_color
    FROM messages m JOIN users u ON u.id = m.sender_id
    WHERE m.booking_id = ?
    ORDER BY m.created_at ASC
  `).all(booking.id);

  res.json({ booking, messages });
});

// POST /api/bookings — create a booking request
router.post('/', authenticate, (req, res) => {
  const { listing_id, kg_requested, item_desc } = req.body;
  if (!listing_id || !kg_requested || !item_desc) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const listing = db.prepare('SELECT * FROM listings WHERE id = ? AND is_active = 1').get(listing_id);
  if (!listing) return res.status(404).json({ error: 'Listing not found or inactive' });
  if (listing.user_id === req.user.id) return res.status(400).json({ error: 'Cannot book your own listing' });
  if (parseFloat(kg_requested) > listing.available_kg) {
    return res.status(400).json({ error: `Only ${listing.available_kg} kg available` });
  }

  const base = parseFloat(kg_requested) * listing.price_per_kg;
  const fee = base * PLATFORM_FEE_RATE;
  const id = uuidv4();

  db.prepare(`
    INSERT INTO bookings (id, listing_id, sender_id, traveler_id, kg_requested, item_desc, total_price, platform_fee, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(id, listing_id, req.user.id, listing.user_id, parseFloat(kg_requested), item_desc, +(base + fee).toFixed(2), +fee.toFixed(2));

  res.status(201).json({ booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) });
});

// PATCH /api/bookings/:id/status — traveler accepts/rejects, sender confirms delivery
router.patch('/:id/status', authenticate, (req, res) => {
  const { status } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const isTraveler = booking.traveler_id === req.user.id;
  const isSender   = booking.sender_id   === req.user.id;

  // Validate allowed transitions
  const allowed = {
    pending:    isTraveler ? ['accepted', 'cancelled'] : ['cancelled'],
    accepted:   isTraveler ? ['in_transit', 'cancelled'] : ['cancelled'],
    in_transit: isSender   ? ['completed'] : [],
  };

  const permittedNext = allowed[booking.status] || [];
  if (!permittedNext.includes(status)) {
    return res.status(400).json({ error: `Cannot transition from '${booking.status}' to '${status}'` });
  }

  db.prepare(`UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, booking.id);

  // When completed, update user stats
  if (status === 'completed') {
    db.prepare('UPDATE users SET total_sends = total_sends + 1 WHERE id = ?').run(booking.sender_id);
    db.prepare('UPDATE users SET total_trips = total_trips + 1 WHERE id = ?').run(booking.traveler_id);
  }

  res.json({ booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id) });
});

// POST /api/bookings/:id/review — leave a review after completion
router.post('/:id/review', authenticate, (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1–5' });

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  if (booking.status !== 'completed') return res.status(400).json({ error: 'Can only review completed bookings' });

  const isSender   = booking.sender_id   === req.user.id;
  const isTraveler = booking.traveler_id === req.user.id;
  if (!isSender && !isTraveler) return res.status(403).json({ error: 'Forbidden' });

  const reviewee_id = isSender ? booking.traveler_id : booking.sender_id;

  try {
    db.prepare(`
      INSERT INTO reviews (id, booking_id, reviewer_id, reviewee_id, rating, comment)
      VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?, ?)
    `).run(booking.id, req.user.id, reviewee_id, parseInt(rating), comment || '');
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Already reviewed' });
    throw e;
  }

  // Recalculate user average rating
  const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE reviewee_id = ?').get(reviewee_id);
  db.prepare('UPDATE users SET rating = ?, review_count = ? WHERE id = ?').run(
    +stats.avg.toFixed(1), stats.cnt, reviewee_id
  );

  res.status(201).json({ success: true });
});

module.exports = router;
