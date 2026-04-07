import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, StatusPill, Badge, Spinner, EmptyState, Button } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { format } from 'date-fns';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab]         = useState('sender');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [acting, setActing]     = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    loadBookings();
  }, [user, tab]);

  async function loadBookings() {
    setLoading(true);
    try {
      const { data } = await api.get(`/bookings?role=${tab}`);
      setBookings(data.bookings);
    } finally { setLoading(false); }
  }

  async function updateStatus(bookingId, status) {
    setActing(bookingId);
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      loadBookings();
    } finally { setActing(null); }
  }

  // Stats
  const completed = bookings.filter(b => b.status === 'completed').length;
  const active    = bookings.filter(b => ['pending','accepted','in_transit'].includes(b.status)).length;
  const totalSpent = bookings
    .filter(b => b.status === 'completed' && tab === 'sender')
    .reduce((s, b) => s + b.total_price, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">My Bookings</h1>
        <p className="text-gray-400 text-sm mt-1">Track your active and past transactions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: 'Active',    value: active,          sub: 'in progress' },
          { label: 'Completed', value: completed,        sub: tab === 'sender' ? 'items sent' : 'trips done' },
          { label: 'Your rating', value: `${user?.rating?.toFixed(1) || '—'} ★`, sub: `${user?.review_count || 0} reviews` },
          { label: tab === 'sender' ? 'Total spent' : 'Total earned',
            value: `$${totalSpent.toFixed(0)}`, sub: 'all time' },
        ].map(s => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-1">{s.label}</div>
            <div className="text-xl font-semibold text-gray-800">{s.value}</div>
            <div className="text-xs text-emerald-600 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {[['sender', 'Sending items'], ['traveler', 'Carrying for others']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setTab(val)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === val ? 'bg-[#1a3c5e] text-white' : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Booking list */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={28} /></div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={tab === 'sender' ? '📦' : '✈️'}
          title={tab === 'sender' ? 'No bookings yet' : 'No trips posted'}
          subtitle={tab === 'sender'
            ? 'Find a traveler on the Explore page and book your first shipment'
            : 'Post your upcoming trip to start earning'}
          action={
            <Button variant="primary" onClick={() => navigate(tab === 'sender' ? '/' : '/listings/new')}>
              {tab === 'sender' ? 'Explore travelers' : 'Post a trip'}
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {bookings.map(b => (
            <BookingRow
              key={b.id}
              booking={b}
              role={tab}
              acting={acting === b.id}
              onStatusUpdate={updateStatus}
              onChatOpen={() => navigate(`/chat/${b.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BookingRow({ booking: b, role, acting, onStatusUpdate, onChatOpen }) {
  const isTraveler = role === 'traveler';

  const canAccept   = isTraveler && b.status === 'pending';
  const canReject   = b.status === 'pending' || b.status === 'accepted';
  const canTransit  = isTraveler && b.status === 'accepted';
  const canComplete = !isTraveler && b.status === 'in_transit';

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 hover:border-blue-200 transition-colors">
      <div className="flex items-start gap-4">
        {/* Route block */}
        <div className="bg-blue-50 rounded-xl px-4 py-3 min-w-fit">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1a3c5e] text-sm">{b.from_city}</span>
            <span className="text-gray-300 text-xs">→</span>
            <span className="font-semibold text-[#1a3c5e] text-sm">{b.to_city}</span>
          </div>
          <div className="text-xs text-gray-400 mt-0.5">
            {b.travel_date ? format(new Date(b.travel_date), 'MMM d, yyyy') : ''}
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-medium text-sm text-gray-800">
              {isTraveler ? b.sender_name : b.traveler_name}
            </span>
            <StatusPill status={b.status} />
          </div>
          <div className="text-sm text-gray-400 line-clamp-1">{b.item_desc}</div>
          <div className="flex gap-3 mt-1.5 text-xs text-gray-400">
            <span>{b.kg_requested} kg</span>
            <span>·</span>
            <span className="font-medium text-gray-600">${b.total_price?.toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={onChatOpen}
            className="text-xs border border-gray-200 text-gray-500 hover:bg-gray-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            💬 Chat
          </button>
          {canAccept && (
            <button
              onClick={() => onStatusUpdate(b.id, 'accepted')}
              disabled={acting}
              className="text-xs bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {acting ? '...' : 'Accept'}
            </button>
          )}
          {canTransit && (
            <button
              onClick={() => onStatusUpdate(b.id, 'in_transit')}
              disabled={acting}
              className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {acting ? '...' : 'Mark In Transit'}
            </button>
          )}
          {canComplete && (
            <button
              onClick={() => onStatusUpdate(b.id, 'completed')}
              disabled={acting}
              className="text-xs bg-[#1a3c5e] hover:bg-[#163255] text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {acting ? '...' : '✓ Confirm Delivery'}
            </button>
          )}
          {canReject && (
            <button
              onClick={() => onStatusUpdate(b.id, 'cancelled')}
              disabled={acting}
              className="text-xs text-red-400 hover:text-red-600 px-2 py-1.5 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
