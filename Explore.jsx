import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListingCard } from '../components/ListingCard';
import { Spinner, EmptyState, Button } from '../components/UI';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const CITIES = ['Dubai', 'London', 'Manchester', 'Paris', 'New York', 'Toronto', 'Karachi', 'Mumbai', 'Sydney', 'Singapore'];

export default function Explore() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState('');
  const [filters, setFilters]     = useState({ from: '', to: '', date: '', min_kg: '' });

  const fetchListings = useCallback(async (f = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (f.from)   params.from    = f.from;
      if (f.to)     params.to      = f.to;
      if (f.date)   params.date    = f.date;
      if (f.min_kg) params.min_kg  = f.min_kg;
      const { data } = await api.get('/listings', { params });
      setListings(data.listings);
    } catch { setListings([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchListings({}); }, []);

  function handleSearch(e) {
    e.preventDefault();
    fetchListings(filters);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#1a3c5e] text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg z-50 animate-bounce-in">
          {toast}
        </div>
      )}

      {/* Hero */}
      <div className="bg-gradient-to-br from-[#1a3c5e] to-[#1e5fa8] text-white">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="max-w-2xl">
            <div className="text-amber-400 text-xs font-semibold uppercase tracking-widest mb-4">
              Peer-to-Peer Luggage
            </div>
            <h1 className="font-serif text-5xl leading-tight mb-4">
              Send anything,<br /><em>anywhere.</em>
            </h1>
            <p className="text-blue-100 text-lg leading-relaxed mb-8 max-w-xl">
              Connect with real travelers flying your route. Ship items cheaper
              than any courier — with people you can trust.
            </p>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => document.getElementById('listings-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-amber-400 hover:bg-amber-500 text-white font-medium px-6 py-3 rounded-xl transition-colors"
              >
                Find a Traveler
              </button>
              {user ? (
                <button
                  onClick={() => navigate('/listings/new')}
                  className="border border-white/30 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-xl transition-colors"
                >
                  Post Your Trip
                </button>
              ) : (
                <button
                  onClick={() => navigate('/signup')}
                  className="border border-white/30 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-xl transition-colors"
                >
                  Get Started Free
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 py-4 flex gap-8 flex-wrap">
            {[['2,400+', 'Trips posted'], ['18 cities', 'Covered'], ['4.8★', 'Avg rating'], ['$0', 'Insurance fee']].map(([val, label]) => (
              <div key={label}>
                <div className="font-semibold text-white">{val}</div>
                <div className="text-blue-300 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div className="max-w-6xl mx-auto px-4 -mt-6 mb-10 relative z-10">
        <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5">
          <div className="flex gap-3 flex-wrap items-end">
            <div className="flex flex-col gap-1 flex-1 min-w-32">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">From</label>
              <input
                list="cities-from"
                placeholder="Dubai"
                value={filters.from}
                onChange={e => setFilters(f => ({ ...f, from: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-gray-50"
              />
              <datalist id="cities-from">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
            </div>
            <div className="text-gray-300 text-xl pb-2.5">→</div>
            <div className="flex flex-col gap-1 flex-1 min-w-32">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">To</label>
              <input
                list="cities-to"
                placeholder="London"
                value={filters.to}
                onChange={e => setFilters(f => ({ ...f, to: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-gray-50"
              />
              <datalist id="cities-to">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
            </div>
            <div className="flex flex-col gap-1 w-40">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Date</label>
              <input
                type="date"
                value={filters.date}
                onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-gray-50"
              />
            </div>
            <div className="flex flex-col gap-1 w-32">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Min kg</label>
              <select
                value={filters.min_kg}
                onChange={e => setFilters(f => ({ ...f, min_kg: e.target.value }))}
                className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 bg-gray-50"
              >
                <option value="">Any</option>
                <option value="3">3+ kg</option>
                <option value="5">5+ kg</option>
                <option value="10">10+ kg</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-[#1a3c5e] text-white font-medium px-6 py-2.5 rounded-lg text-sm hover:bg-[#163255] transition-colors whitespace-nowrap"
            >
              Search
            </button>
            {(filters.from || filters.to || filters.date || filters.min_kg) && (
              <button
                type="button"
                onClick={() => { setFilters({ from: '', to: '', date: '', min_kg: '' }); fetchListings({}); }}
                className="text-gray-400 hover:text-gray-600 text-sm px-2 py-2.5"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Listings */}
      <div className="max-w-6xl mx-auto px-4 pb-16" id="listings-section">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Available Travelers</h2>
            {!loading && <p className="text-sm text-gray-400">{listings.length} trips found</p>}
          </div>
          {user && (
            <Button variant="ghost" onClick={() => navigate('/listings/new')}>
              + Post your trip
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size={32} /></div>
        ) : listings.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="No travelers found"
            subtitle="Try adjusting your route or dates"
            action={<Button variant="ghost" onClick={() => { setFilters({ from: '', to: '', date: '', min_kg: '' }); fetchListings({}); }}>Clear filters</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map(l => (
              <ListingCard
                key={l.id}
                listing={l}
                onBooked={() => showToast('✓ Booking request sent! Check your dashboard.')}
              />
            ))}
          </div>
        )}
      </div>

      {/* How it works */}
      <div className="bg-white border-t border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center mb-10">
            <h2 className="font-serif text-3xl text-[#1a3c5e] mb-2">How Luggage Link works</h2>
            <p className="text-gray-400">Three steps. Zero stress.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { icon: '🔍', step: '01', title: 'Search your route', desc: 'Find travelers flying from your city to your destination on the right date.' },
              { icon: '📦', step: '02', title: 'Book their space',  desc: 'Request the kg you need. Agree on item details and arrange handoff.' },
              { icon: '🤝', step: '03', title: 'Meet & hand over',  desc: 'Meet at the airport or agreed location. Hand over your packed items.' },
              { icon: '✓',  step: '04', title: 'Confirm delivery',  desc: 'Your payment is released only after you confirm your items arrived safely.' },
            ].map(s => (
              <div key={s.step} className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-2xl mx-auto mb-4">{s.icon}</div>
                <div className="text-xs font-semibold text-blue-300 tracking-widest mb-2">{s.step}</div>
                <h3 className="font-semibold text-gray-800 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
