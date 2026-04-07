import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Avatar, Spinner, EmptyState, Button } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import api from '../utils/api';
import { format, isToday, isYesterday } from 'date-fns';

export default function Chat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { bookingId: paramBookingId } = useParams();
  const { joinBooking, sendMessage, onMessage } = useSocket();

  const [bookings, setBookings]         = useState([]);
  const [activeBooking, setActiveBooking] = useState(null);
  const [messages, setMessages]         = useState([]);
  const [input, setInput]               = useState('');
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadingMsgs, setLoadingMsgs]   = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    loadConversations();
  }, [user]);

  // Auto-select booking from URL param
  useEffect(() => {
    if (paramBookingId && bookings.length > 0) {
      const b = bookings.find(x => x.id === paramBookingId);
      if (b) openChat(b);
    }
  }, [paramBookingId, bookings]);

  // Register socket message handler
  useEffect(() => {
    const cleanup = onMessage((msg) => {
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });
    return cleanup;
  }, [onMessage]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadConversations() {
    setLoadingBookings(true);
    try {
      // Get bookings from both roles and merge
      const [senderRes, travelerRes] = await Promise.all([
        api.get('/bookings?role=sender'),
        api.get('/bookings?role=traveler'),
      ]);
      const all = [...senderRes.data.bookings, ...travelerRes.data.bookings];
      // Deduplicate by id
      const unique = [...new Map(all.map(b => [b.id, b])).values()];
      // Only show bookings with accepted+ status (so there's something to chat about)
      const chatBookings = unique.filter(b => b.status !== 'cancelled');
      setBookings(chatBookings);

      // If URL param, open that one; else open first
      if (!paramBookingId && chatBookings.length > 0) {
        openChat(chatBookings[0]);
      }
    } finally { setLoadingBookings(false); }
  }

  async function openChat(booking) {
    setActiveBooking(booking);
    setLoadingMsgs(true);
    setMessages([]);
    try {
      const { data } = await api.get(`/messages/${booking.id}`);
      setMessages(data.messages);
      joinBooking(booking.id);
    } finally { setLoadingMsgs(false); }
  }

  function handleSend() {
    if (!input.trim() || !activeBooking) return;
    sendMessage(activeBooking.id, input.trim());
    setInput('');
  }

  function formatMsgTime(ts) {
    const d = new Date(ts);
    if (isToday(d))     return format(d, 'h:mm a');
    if (isYesterday(d)) return 'Yesterday ' + format(d, 'h:mm a');
    return format(d, 'MMM d, h:mm a');
  }

  function getOtherPerson(booking) {
    const isSender = booking.sender_id === user?.id;
    return {
      name:     isSender ? booking.traveler_name : booking.sender_name,
      initials: isSender ? booking.traveler_initials : booking.sender_initials,
      color:    isSender ? booking.traveler_color   : booking.sender_color,
    };
  }

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-4">Messages</h1>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden flex" style={{ height: 560 }}>

        {/* Sidebar */}
        <div className="w-64 border-r border-gray-100 flex flex-col flex-shrink-0">
          <div className="px-4 py-3 border-b border-gray-100 text-sm font-medium text-gray-500">
            Conversations
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingBookings ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : bookings.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-400">
                No conversations yet.<br />Book a trip to start chatting.
              </div>
            ) : (
              bookings.map(b => {
                const other = getOtherPerson(b);
                const isActive = activeBooking?.id === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => openChat(b)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-3 border-b border-gray-50 transition-colors
                      ${isActive ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                  >
                    <Avatar initials={other.initials} color={other.color} size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{other.name}</div>
                      <div className="text-xs text-gray-400 truncate">
                        {b.from_city} → {b.to_city}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Chat main */}
        {activeBooking ? (
          <div className="flex-1 flex flex-col min-w-0">
            {/* Chat header */}
            <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-3">
              {(() => {
                const other = getOtherPerson(activeBooking);
                return (
                  <>
                    <Avatar initials={other.initials} color={other.color} size={34} />
                    <div>
                      <div className="text-sm font-medium text-gray-800">{other.name}</div>
                      <div className="text-xs text-emerald-500">
                        {activeBooking.from_city} → {activeBooking.to_city}
                      </div>
                    </div>
                  </>
                );
              })()}
              <div className="ml-auto">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="text-xs border border-gray-200 text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  View Booking
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {loadingMsgs ? (
                <div className="flex justify-center py-10"><Spinner /></div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 text-sm">
                  <div className="text-3xl mb-2">💬</div>
                  Start the conversation! Introduce yourself and discuss handoff details.
                </div>
              ) : (
                messages.map(m => {
                  const isMine = m.sender_id === user.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      {!isMine && (
                        <Avatar initials={m.avatar_initials} color="#1a3c5e" size={28} className="mr-2 mt-1" />
                      )}
                      <div className={`max-w-xs lg:max-w-md`}>
                        <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                          ${isMine
                            ? 'bg-[#1a3c5e] text-white rounded-br-sm'
                            : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                          }`}
                        >
                          {m.content}
                        </div>
                        <div className={`text-xs text-gray-400 mt-1 ${isMine ? 'text-right' : ''}`}>
                          {formatMsgTime(m.created_at)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="px-4 py-3 border-t border-gray-100 flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Type a message..."
                className="flex-1 border border-gray-200 rounded-full px-4 py-2 text-sm outline-none focus:border-blue-400 bg-gray-50 transition-colors"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="w-9 h-9 bg-[#1a3c5e] hover:bg-[#163255] text-white rounded-full flex items-center justify-center text-sm transition-colors disabled:opacity-40 flex-shrink-0"
              >
                ↑
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            {loadingBookings ? <Spinner /> : 'Select a conversation'}
          </div>
        )}
      </div>
    </div>
  );
}
