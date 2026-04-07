require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const bookingRoutes = require('./routes/bookings');
const messageRoutes = require('./routes/messages');
const userRoutes = require('./routes/users');

const { authenticateSocket } = require('./middleware/auth');
const db = require('./db/database');

const app = express();
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── REST Routes ──────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ─── Socket.io – Real-time chat ───────────────────────────────────────────────
io.use(authenticateSocket);

io.on('connection', (socket) => {
  const userId = socket.user.id;
  console.log(`[socket] user ${userId} connected`);

  // Join a booking-specific room to scope messages
  socket.on('join_booking', (bookingId) => {
    socket.join(`booking:${bookingId}`);
    console.log(`[socket] user ${userId} joined booking:${bookingId}`);
  });

  socket.on('send_message', ({ bookingId, content }) => {
    if (!bookingId || !content?.trim()) return;

    const stmt = db.prepare(`
      INSERT INTO messages (id, booking_id, sender_id, content, created_at)
      VALUES (lower(hex(randomblob(16))), ?, ?, ?, datetime('now'))
    `);
    const result = stmt.run(bookingId, userId, content.trim());

    const message = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar_initials
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.rowid = ?
    `).get(result.lastInsertRowid);

    // Broadcast to everyone in the booking room (including sender)
    io.to(`booking:${bookingId}`).emit('new_message', message);
  });

  socket.on('disconnect', () => {
    console.log(`[socket] user ${userId} disconnected`);
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`\n🧳 Luggage Link API running on http://localhost:${PORT}`);
  console.log(`   WebSocket server ready`);
  console.log(`   DB: ${path.resolve('./db/luggage_link.db')}\n`);
});
