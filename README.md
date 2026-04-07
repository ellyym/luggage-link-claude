# 🧳 Luggage Link

> Peer-to-peer luggage space marketplace. Think Airbnb + Uber, but for suitcase space.

Travelers with extra luggage allowance sell that space to people who need to send items internationally — cheaper than any courier, backed by real trust signals.

---

## Quick Start

```bash
# 1. Clone / download this project
# 2. Install all dependencies
npm run install:all

# 3. Set up environment
cp backend/.env.example backend/.env

# 4. Seed the database (creates 7 users, 7 listings, bookings, messages, reviews)
npm run seed

# 5. Start both servers
npm run dev
```

Open **http://localhost:3000**

**Demo login:** `ahmed@example.com` / `password123`

---

## Project Structure

```
luggage-link/
├── backend/
│   ├── server.js              # Express + Socket.io entry point
│   ├── db/
│   │   ├── database.js        # SQLite schema + connection
│   │   └── seed.js            # Sample data
│   ├── middleware/
│   │   └── auth.js            # JWT auth (REST + Socket.io)
│   └── routes/
│       ├── auth.js            # POST /signup, /login, GET /me
│       ├── listings.js        # GET/POST/PATCH/DELETE /listings
│       ├── bookings.js        # Bookings + state machine + reviews
│       ├── messages.js        # Message history
│       └── users.js           # Public profiles
│
└── frontend/
    └── src/
        ├── App.jsx            # Router + protected routes
        ├── context/
        │   └── AuthContext.jsx  # Global auth state
        ├── hooks/
        │   └── useSocket.js     # Socket.io hook
        ├── utils/
        │   └── api.js           # Axios instance with JWT
        ├── components/
        │   ├── UI.jsx           # Avatar, Button, Card, Badge, etc.
        │   ├── ListingCard.jsx  # Card + inline booking panel
        │   └── Navbar.jsx       # Sticky nav
        └── pages/
            ├── Explore.jsx      # Landing + search + listing grid
            ├── Dashboard.jsx    # Bookings as sender/traveler
            ├── Chat.jsx         # Real-time messaging
            ├── Profile.jsx      # User profile + reviews
            ├── PostTrip.jsx     # Create a new listing
            └── Auth.jsx         # Login + Signup
```

---

## API Reference

### Auth
| Method | Endpoint         | Auth | Description     |
|--------|------------------|------|-----------------|
| POST   | /api/auth/signup | —    | Create account  |
| POST   | /api/auth/login  | —    | Get JWT token   |
| GET    | /api/auth/me     | ✓    | Current user    |

### Listings
| Method | Endpoint            | Auth | Description                   |
|--------|---------------------|------|-------------------------------|
| GET    | /api/listings       | opt  | Search (from, to, date, kg)   |
| GET    | /api/listings/:id   | opt  | Single listing + reviews      |
| POST   | /api/listings       | ✓    | Create trip listing           |
| PATCH  | /api/listings/:id   | ✓    | Update (owner only)           |
| DELETE | /api/listings/:id   | ✓    | Soft delete                   |

### Bookings
| Method | Endpoint                     | Auth | Description                       |
|--------|------------------------------|------|-----------------------------------|
| GET    | /api/bookings?role=sender    | ✓    | My bookings as sender             |
| GET    | /api/bookings?role=traveler  | ✓    | My bookings as traveler           |
| POST   | /api/bookings                | ✓    | Create booking request            |
| PATCH  | /api/bookings/:id/status     | ✓    | Accept / transit / complete       |
| POST   | /api/bookings/:id/review     | ✓    | Leave a review (post-completion)  |

### Messages
| Method | Endpoint                  | Auth | Description         |
|--------|---------------------------|------|---------------------|
| GET    | /api/messages/:bookingId  | ✓    | Message history     |

### Users
| Method | Endpoint       | Auth | Description         |
|--------|----------------|------|---------------------|
| GET    | /api/users/:id | —    | Public profile      |
| PATCH  | /api/users/me  | ✓    | Update bio/name     |

---

## Booking State Machine

```
pending ──(traveler accepts)──► accepted ──(traveler marks)──► in_transit ──(sender confirms)──► completed
   │                                │
   └──(anyone cancels)──► cancelled ◄──┘
```

Payment is conceptually held in escrow and released on `completed`.

---

## Real-time Chat

Socket.io events:
- `join_booking(bookingId)` — join a private room
- `send_message({ bookingId, content })` — broadcast to room
- `new_message(message)` — received by all room members

---

## Deploying to Replit

1. Create a new **Node.js Replit**
2. Upload this entire folder
3. Set Secrets (Replit's env vars):
   - `JWT_SECRET` → any long random string
   - `FRONTEND_URL` → your Replit frontend URL
   - `REACT_APP_API_URL` → your Replit backend URL + `/api`
   - `REACT_APP_SOCKET_URL` → your Replit backend URL
4. Run `npm run install:all && npm run seed`
5. Start with `npm run dev`

---

## Startup Ideas

### Virality hooks
- "Saved $XXX vs DHL" stat on every completed booking — users will share this
- Referral codes: sender gets 10% off first booking when referred
- Shareable traveler profile links
- "Routes I fly" feature — traveler sets recurring routes, gets notified of demand

### Monetisation (beyond 10% fee)
- **Featured listings** — $5 to appear at top of search results for 7 days
- **Verified Business accounts** — monthly subscription for frequent travelers
- **Insurance add-on** — partner with a micro-insurance provider
- **Airport storage** — partner with luggage storage at key airports
- **B2B** — small businesses sending samples internationally

### Trust-building features (next sprint)
- Passport/ID verification via Stripe Identity or Jumio
- Linked LinkedIn profile badge
- "Trusted network" — vouch for friends
- Live GPS share during in-transit phase
- WhatsApp-style read receipts in chat
- Video verification call before first booking

### Growth markets (2026)
- Dubai → South Asia corridor (huge demand, underserved)
- Student routes (UK universities ↔ home countries)
- London ↔ Lagos, Toronto ↔ Lagos (diaspora remittance shipping)

---

## Tech Stack

| Layer      | Tech                              |
|------------|-----------------------------------|
| Frontend   | React 18 + React Router 6         |
| Styling    | Tailwind CSS + DM Sans/Serif      |
| State      | React Context + localStorage      |
| HTTP       | Axios (JWT interceptor)           |
| Realtime   | Socket.io v4                      |
| Backend    | Node.js + Express 4               |
| Database   | SQLite via better-sqlite3         |
| Auth       | bcryptjs + JWT (30d expiry)       |
| Deploy     | Replit / Railway / Render         |

---

Built with ❤️ as a production-ready MVP.
Scale when you have traction — don't pre-optimise.
