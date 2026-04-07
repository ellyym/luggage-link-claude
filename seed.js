require('dotenv').config({ path: '../.env' });
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

console.log('🌱 Seeding Luggage Link database...\n');

// Clear existing data (for clean re-seeds)
db.exec(`
  DELETE FROM reviews;
  DELETE FROM messages;
  DELETE FROM bookings;
  DELETE FROM listings;
  DELETE FROM users;
`);

// ─── Users ────────────────────────────────────────────────────────────────────
const passwordHash = bcrypt.hashSync('password123', 10);

const users = [
  { id: uuidv4(), name: 'Ahmed Hassan',   email: 'ahmed@example.com',  avatar_initials: 'AH', avatar_color: '#1a3c5e', bio: 'Dubai-based professional. Frequent sender.',           is_verified: 1, rating: 4.9, review_count: 12 },
  { id: uuidv4(), name: 'Layla Mansouri', email: 'layla@example.com',  avatar_initials: 'LM', avatar_color: '#3a7bd5', bio: 'I fly DXB-LHR every month for work.',                  is_verified: 1, rating: 4.9, review_count: 28, total_trips: 24 },
  { id: uuidv4(), name: 'Ravi Kumar',     email: 'ravi@example.com',   avatar_initials: 'RK', avatar_color: '#1a9e6e', bio: 'Student flying back to Manchester each semester.',      is_verified: 1, rating: 5.0, review_count: 14, total_trips: 8 },
  { id: uuidv4(), name: 'Sara Johansson', email: 'sara@example.com',   avatar_initials: 'SJ', avatar_color: '#c94040', bio: 'Business traveler. Paris every 3 weeks.',               is_verified: 1, rating: 4.8, review_count: 41, total_trips: 36 },
  { id: uuidv4(), name: 'Omar Farooq',    email: 'omar@example.com',   avatar_initials: 'OF', avatar_color: '#b07b1a', bio: 'New to Luggage Link. ID fully verified.',               is_verified: 1, rating: 4.7, review_count: 9,  total_trips: 5 },
  { id: uuidv4(), name: 'Nadia Rehman',   email: 'nadia@example.com',  avatar_initials: 'NR', avatar_color: '#6e3aad', bio: 'Monthly Karachi flights. Huge allowance available.',    is_verified: 1, rating: 4.9, review_count: 33, total_trips: 30 },
  { id: uuidv4(), name: 'James Thompson', email: 'james@example.com',  avatar_initials: 'JT', avatar_color: '#1a5c8e', bio: 'First class flyer. Extra checked bags always available.',is_verified: 1, rating: 4.6, review_count: 7,  total_trips: 12 },
];

const insertUser = db.prepare(`
  INSERT INTO users (id, name, email, password_hash, avatar_initials, avatar_color, bio, is_verified, rating, review_count, total_trips, total_sends)
  VALUES (@id, @name, @email, @password_hash, @avatar_initials, @avatar_color, @bio, @is_verified, @rating, @review_count, @total_trips, @total_sends)
`);

for (const u of users) {
  insertUser.run({ ...u, password_hash: passwordHash, total_trips: u.total_trips || 0, total_sends: u.total_sends || 0 });
}

console.log(`✅ ${users.length} users created`);

// ─── Listings ─────────────────────────────────────────────────────────────────
const [ahmed, layla, ravi, sara, omar, nadia, james] = users;

const listings = [
  { id: uuidv4(), user_id: layla.id, from_city: 'Dubai',  to_city: 'London',     travel_date: '2026-04-14', available_kg: 8,  price_per_kg: 12, description: 'Frequent flyer, trusted by 28 senders. Happy to take clothes, gifts, documents.', allowed_items: JSON.stringify(['Clothes','Documents','Electronics','Gifts']) },
  { id: uuidv4(), user_id: ravi.id,  from_city: 'Dubai',  to_city: 'Manchester', travel_date: '2026-04-16', available_kg: 5,  price_per_kg: 10, description: 'Student returning home each semester. Very careful with items.', allowed_items: JSON.stringify(['Clothes','Documents','Gifts']) },
  { id: uuidv4(), user_id: sara.id,  from_city: 'Dubai',  to_city: 'Paris',      travel_date: '2026-04-18', available_kg: 12, price_per_kg: 9,  description: 'Business traveler flying monthly. Large luggage allowance. Insurance available.', allowed_items: JSON.stringify(['Clothes','Electronics','Documents','Fragile','Food']) },
  { id: uuidv4(), user_id: omar.id,  from_city: 'Dubai',  to_city: 'Toronto',    travel_date: '2026-04-20', available_kg: 7,  price_per_kg: 14, description: 'New to Luggage Link but ID verified and passport checked. Clothes only preferred.', allowed_items: JSON.stringify(['Clothes']) },
  { id: uuidv4(), user_id: nadia.id, from_city: 'Dubai',  to_city: 'Karachi',    travel_date: '2026-04-15', available_kg: 15, price_per_kg: 6,  description: 'Flies monthly. Huge allowance. Food items and fragile packages welcome.', allowed_items: JSON.stringify(['Clothes','Food','Fragile','Electronics','Gifts']) },
  { id: uuidv4(), user_id: james.id, from_city: 'Dubai',  to_city: 'New York',   travel_date: '2026-04-22', available_kg: 6,  price_per_kg: 16, description: 'First class — extra checked bags always available. Priority handling.', allowed_items: JSON.stringify(['Clothes','Documents','Electronics','Fragile']) },
  { id: uuidv4(), user_id: layla.id, from_city: 'London', to_city: 'Dubai',      travel_date: '2026-04-28', available_kg: 10, price_per_kg: 11, description: 'Return journey — happy to bring items back to Dubai too.', allowed_items: JSON.stringify(['Clothes','Documents','Gifts','Electronics']) },
];

const insertListing = db.prepare(`
  INSERT INTO listings (id, user_id, from_city, to_city, travel_date, available_kg, price_per_kg, description, allowed_items)
  VALUES (@id, @user_id, @from_city, @to_city, @travel_date, @available_kg, @price_per_kg, @description, @allowed_items)
`);

for (const l of listings) insertListing.run(l);
console.log(`✅ ${listings.length} listings created`);

// ─── Bookings ─────────────────────────────────────────────────────────────────
const booking1Id = uuidv4();
const booking2Id = uuidv4();
const booking3Id = uuidv4();

const insertBooking = db.prepare(`
  INSERT INTO bookings (id, listing_id, sender_id, traveler_id, kg_requested, item_desc, total_price, platform_fee, status, created_at, updated_at)
  VALUES (@id, @listing_id, @sender_id, @traveler_id, @kg_requested, @item_desc, @total_price, @platform_fee, @status, @created_at, @updated_at)
`);

insertBooking.run({ id: booking1Id, listing_id: listings[0].id, sender_id: ahmed.id, traveler_id: layla.id, kg_requested: 3, item_desc: 'Clothes and small gifts', total_price: 39.6,  platform_fee: 3.6,  status: 'accepted',   created_at: '2026-04-08 10:00:00', updated_at: '2026-04-08 11:00:00' });
insertBooking.run({ id: booking2Id, listing_id: listings[4].id, sender_id: ahmed.id, traveler_id: nadia.id, kg_requested: 5, item_desc: 'Dried food packets and clothes', total_price: 33,    platform_fee: 3,    status: 'pending',    created_at: '2026-04-08 14:00:00', updated_at: '2026-04-08 14:00:00' });
insertBooking.run({ id: booking3Id, listing_id: listings[2].id, sender_id: ahmed.id, traveler_id: sara.id,  kg_requested: 2, item_desc: 'Books and documents',          total_price: 19.8,  platform_fee: 1.8,  status: 'completed',  created_at: '2026-03-08 09:00:00', updated_at: '2026-03-10 18:00:00' });

console.log(`✅ 3 bookings created`);

// ─── Messages ─────────────────────────────────────────────────────────────────
const insertMsg = db.prepare(`
  INSERT INTO messages (id, booking_id, sender_id, content, created_at)
  VALUES (lower(hex(randomblob(16))), @booking_id, @sender_id, @content, @created_at)
`);

const msgs1 = [
  { booking_id: booking1Id, sender_id: layla.id, content: "Hi! I saw your booking request. Happy to carry your 3 kg.",                               created_at: '2026-04-08 09:14:00' },
  { booking_id: booking1Id, sender_id: ahmed.id, content: "Amazing, thanks Layla! It's mostly clothes and a few small gifts.",                        created_at: '2026-04-08 09:22:00' },
  { booking_id: booking1Id, sender_id: layla.id, content: "No problem at all. Can we meet at Terminal 3 departure, 2 hours before?",                  created_at: '2026-04-08 09:30:00' },
  { booking_id: booking1Id, sender_id: ahmed.id, content: "Perfect, I'll be there. What time is your check-in?",                                     created_at: '2026-04-08 09:31:00' },
  { booking_id: booking1Id, sender_id: layla.id, content: "Check-in opens at 7am. Let's meet at 8am sharp at T3 departures. See you then!",          created_at: '2026-04-08 09:45:00' },
];

const msgs2 = [
  { booking_id: booking2Id, sender_id: ahmed.id, content: "Hi Nadia, I'd like to send 5 kg of personal items to Karachi.",                           created_at: '2026-04-08 07:00:00' },
  { booking_id: booking2Id, sender_id: nadia.id, content: "Thanks for reaching out! What kind of items are they?",                                    created_at: '2026-04-08 07:12:00' },
  { booking_id: booking2Id, sender_id: ahmed.id, content: "Mainly clothes and some dried food packets — nothing fragile.",                            created_at: '2026-04-08 07:13:00' },
  { booking_id: booking2Id, sender_id: nadia.id, content: "That's totally fine with me! I'll confirm tonight after I check my luggage allowance.",    created_at: '2026-04-08 07:30:00' },
];

for (const m of [...msgs1, ...msgs2]) insertMsg.run(m);
console.log(`✅ ${msgs1.length + msgs2.length} messages created`);

// ─── Reviews ──────────────────────────────────────────────────────────────────
const insertReview = db.prepare(`
  INSERT INTO reviews (id, booking_id, reviewer_id, reviewee_id, rating, comment, created_at)
  VALUES (lower(hex(randomblob(16))), @booking_id, @reviewer_id, @reviewee_id, @rating, @comment, @created_at)
`);

insertReview.run({ booking_id: booking3Id, reviewer_id: sara.id,  reviewee_id: ahmed.id, rating: 5, comment: "Ahmed packed everything neatly and was at the meeting point on time. Super easy to work with. Would recommend!", created_at: '2026-03-10 20:00:00' });
insertReview.run({ booking_id: booking3Id, reviewer_id: ahmed.id, reviewee_id: sara.id,  rating: 5, comment: "Sara was professional and very communicative. Items arrived in perfect condition.", created_at: '2026-03-10 21:00:00' });

console.log(`✅ 2 reviews created`);
console.log('\n🎉 Seed complete! Login with: ahmed@example.com / password123\n');
