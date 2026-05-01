import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, ArrowRight, Zap, Shield, Star, TrendingUp, ChevronRight, Calendar, Users, Ticket, Play } from 'lucide-react';
import EventCard from '../components/events/EventCard';
import { EventCardSkeleton } from '../components/common/PageLoader';
import { eventAPI } from '../api';
import { CATEGORIES, POPULAR_CITIES } from '../constants';
import { formatCurrency } from '../utils';

const HERO_WORDS = ['Comedy Shows', 'Food Festivals', 'Live Music', 'Art Exhibitions', 'Tech Meetups', 'Yoga Classes'];

const STATS = [
  { value: '500+', label: 'Cities', icon: MapPin },
  { value: '10K+', label: 'Events', icon: Calendar },
  { value: '2L+',  label: 'Attendees', icon: Users },
  { value: '₹0',   label: 'Fee on Free Events', icon: Ticket },
];

const HOW_IT_WORKS = [
  { n: '01', title: 'Pick Your City', desc: "Tell us where you are — we'll surface the best events within 50km.", color: '#6C47FF', icon: MapPin },
  { n: '02', title: 'Discover & Filter', desc: 'Browse 12+ categories, filter by price, date and distance. Free to paid, all in one place.', color: '#FF6B35', icon: Zap },
  { n: '03', title: 'Book Instantly', desc: 'Secure payment via Razorpay. QR ticket in your inbox in seconds.', color: '#00D4AA', icon: Ticket },
];

const TESTIMONIALS = [
  { name: 'Priya Sharma', city: 'Nashik', role: 'Regular Attendee', text: "Finally found amazing events happening right in Nashik! I had no idea there was so much happening in my own city.", rating: 5, initials: 'PS', color: '#6C47FF' },
  { name: 'Rahul Joshi', city: 'Pune', role: 'Event Organizer', text: "Sold 400 tickets for my comedy show in under 3 days. The QR check-in system saved hours at the door.", rating: 5, initials: 'RJ', color: '#FF6B35' },
  { name: 'Ananya Singh', city: 'Indore', role: 'Workshop Attendee', text: "Love how easy it is to find free workshops. Indore has so much talent — LocalFest finally shows it all.", rating: 5, initials: 'AS', color: '#00D4AA' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchCity, setSearchCity] = useState('');
  const [wordIdx, setWordIdx]       = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);

  const filtered = POPULAR_CITIES.filter((c) => c.name.toLowerCase().includes(searchCity.toLowerCase()));

  const { data: featuredData, isLoading: fl } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: async () => { const { data } = await eventAPI.getFeatured(); return data.data.events; },
    staleTime: 5 * 60 * 1000,
  });
  const { data: trendingData, isLoading: tl } = useQuery({
    queryKey: ['events', 'trending'],
    queryFn: async () => { const { data } = await eventAPI.getTrending({}); return data.data.events; },
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    const t = setInterval(() => setWordIdx((i) => (i + 1) % HERO_WORDS.length), 2800);
    return () => clearInterval(t);
  }, []);

  const goCity = (city) => navigate(`/events?city=${city.name}&lat=${city.lat}&lng=${city.lng}`);
  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchCity.trim() ? `/events?city=${searchCity}` : '/events');
  };

  return (
    <div className="overflow-x-hidden">

      {/* ════════════════════════════════════════════
          HERO
      ════════════════════════════════════════════ */}
      <section className="relative min-h-[100svh] flex items-center justify-center overflow-hidden">
        {/* BG */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, #0D0D1A 0%, #1A0D35 40%, #0D1A2E 100%)' }}>
          {/* Grid lines */}
          <div className="absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: 'linear-gradient(rgba(108,71,255,0.8) 1px,transparent 1px),linear-gradient(90deg,rgba(108,71,255,0.8) 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
          {/* Orbs */}
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full opacity-20 animate-float" style={{ background: 'radial-gradient(circle, #6C47FF 0%, transparent 70%)', filter: 'blur(60px)' }} />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full opacity-15 animate-float" style={{ background: 'radial-gradient(circle, #FF6B35 0%, transparent 70%)', filter: 'blur(80px)', animationDelay: '2s' }} />
          <div className="absolute top-3/4 left-1/2 w-[300px] h-[300px] rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #00D4AA 0%, transparent 70%)', filter: 'blur(60px)' }} />
        </div>

        <div className="relative container-app pt-28 pb-16 text-center">
          {/* Announcement pill */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full mb-8 text-sm font-semibold text-white/80 glass">
            <span className="w-2 h-2 rounded-full bg-[#00D4AA] animate-pulse" />
            India's #1 Hyperlocal Event Platform
            <span className="px-2 py-0.5 bg-[#FF6B35] rounded-full text-white text-[11px] font-black">NEW</span>
          </motion.div>

          {/* Main headline */}
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-4">
            Discover<br />
            <span className="relative inline-block">
              <AnimatePresence mode="wait">
                <motion.span key={wordIdx} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.35 }}
                  className="block" style={{ background: 'linear-gradient(135deg, #8B6FFF, #FF6B35)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {HERO_WORDS[wordIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="text-white">Near You</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="text-white/60 text-lg md:text-xl max-w-xl mx-auto mb-10 leading-relaxed">
            From tier-2 cities to 500+ towns — LocalFest connects your community through unforgettable local experiences.
          </motion.p>

          {/* Search Box */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="relative max-w-lg mx-auto">
            <form onSubmit={handleSearch}>
              <div className="flex bg-white rounded-2xl overflow-hidden" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.1)' }}>
                <div className="flex items-center pl-5 text-[#6C47FF]">
                  <MapPin size={20} />
                </div>
                <input type="text" value={searchCity} onChange={(e) => { setSearchCity(e.target.value); setShowDropdown(true); }}
                  onFocus={() => setShowDropdown(true)} onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                  placeholder="Your city — Pune, Nashik, Indore..."
                  className="flex-1 px-3 py-4 text-[#1A1A2E] text-base font-medium outline-none placeholder:text-[#9B9BB5]" />
                <button type="submit" className="m-2 px-5 py-2.5 bg-[#6C47FF] text-white font-bold text-sm rounded-xl hover:bg-[#5234E8] transition-all hover:shadow-lg hover:shadow-[#6C47FF]/40 flex items-center gap-2">
                  <Search size={16} />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </div>
            </form>

            {/* Dropdown */}
            <AnimatePresence>
              {showDropdown && filtered.length > 0 && searchCity && (
                <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl overflow-hidden z-20"
                  style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.15)', border: '1px solid #ECEAF8' }}>
                  {filtered.slice(0, 6).map((city) => (
                    <button key={city.name} onMouseDown={() => goCity(city)}
                      className="flex items-center gap-3 w-full px-4 py-3 hover:bg-[#F5F4FF] transition-colors text-left">
                      <div className="w-8 h-8 rounded-xl bg-[#F0ECFF] flex items-center justify-center flex-shrink-0">
                        <MapPin size={14} className="text-[#6C47FF]" />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-[#1A1A2E]">{city.name}</p>
                        <p className="text-xs text-[#9B9BB5]">{city.state}</p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Quick city chips */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
            className="flex flex-wrap justify-center gap-2 mt-5">
            {POPULAR_CITIES.slice(0, 7).map((city) => (
              <button key={city.name} onClick={() => goCity(city)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-white/60 hover:text-white transition-all glass hover:bg-white/15">
                {city.name}
              </button>
            ))}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.8, repeat: Infinity }}
            className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center pt-2">
            <div className="w-1.5 h-2.5 rounded-full bg-white/50" />
          </motion.div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          STATS BAR
      ════════════════════════════════════════════ */}
      <section className="bg-white border-y border-[#ECEAF8]">
        <div className="container-app py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x divide-[#ECEAF8]">
            {STATS.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex flex-col items-center text-center md:px-8">
                <div className="w-10 h-10 rounded-2xl bg-[#F0ECFF] flex items-center justify-center mb-3">
                  <s.icon size={18} className="text-[#6C47FF]" />
                </div>
                <p className="text-3xl font-black text-[#1A1A2E]">{s.value}</p>
                <p className="text-xs font-semibold text-[#9B9BB5] mt-1 uppercase tracking-wider">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          CATEGORIES
      ════════════════════════════════════════════ */}
      <section className="py-20">
        <div className="container-app">
          <div className="flex items-end justify-between mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1.5 h-6 rounded-full bg-[#6C47FF]" />
                <span className="text-xs font-black text-[#6C47FF] uppercase tracking-widest">Browse</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-[#1A1A2E]">Explore by Category</h2>
              <p className="text-[#6B6B8A] mt-1.5">Find events that match your vibe</p>
            </div>
            <a href="/events" className="hidden md:flex items-center gap-1.5 text-sm font-bold text-[#6C47FF] hover:gap-3 transition-all">
              View all <ArrowRight size={15} />
            </a>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {CATEGORIES.map((cat, i) => (
              <motion.a key={cat.id} href={`/events?category=${cat.id}`}
                initial={{ opacity: 0, scale: 0.85 }} whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }} transition={{ delay: i * 0.04, duration: 0.3 }}
                className="group flex flex-col items-center gap-2.5 p-4 bg-white rounded-2xl border border-[#ECEAF8] cursor-pointer
                  hover:border-transparent transition-all duration-300"
                style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
                whileHover={{ y: -4, boxShadow: '0 16px 40px rgba(108,71,255,0.12)' }}>
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-transform duration-300 group-hover:scale-110"
                  style={{ background: `linear-gradient(135deg, ${cat.color}20, ${cat.color}10)` }}>
                  {cat.emoji}
                </div>
                <span className="text-xs font-bold text-[#6B6B8A] group-hover:text-[#6C47FF] transition-colors text-center leading-tight">
                  {cat.label}
                </span>
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          FEATURED EVENTS
      ════════════════════════════════════════════ */}
      {(fl || (featuredData && featuredData.length > 0)) && (
        <section className="py-16 bg-white">
          <div className="container-app">
            <div className="flex items-end justify-between mb-8">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1.5 h-6 rounded-full bg-[#FF6B35]" />
                  <Zap size={14} className="text-[#FF6B35] fill-[#FF6B35]" />
                  <span className="text-xs font-black text-[#FF6B35] uppercase tracking-widest">Featured</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-black text-[#1A1A2E]">Handpicked Events</h2>
              </div>
              <a href="/events?featured=true" className="hidden md:flex items-center gap-1.5 text-sm font-bold text-[#6C47FF] hover:gap-3 transition-all">
                See all <ArrowRight size={15} />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {fl
                ? Array(3).fill(0).map((_, i) => <EventCardSkeleton key={i} />)
                : featuredData?.slice(0, 6).map((e) => <EventCard key={e._id} event={e} />)
              }
            </div>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════
          HOW IT WORKS
      ════════════════════════════════════════════ */}
      <section className="py-20">
        <div className="container-app">
          <div className="text-center mb-14">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-1.5 h-6 rounded-full bg-[#6C47FF]" />
              <span className="text-xs font-black text-[#6C47FF] uppercase tracking-widest">Simple</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-[#1A1A2E]">How LocalFest Works</h2>
            <p className="text-[#6B6B8A] mt-2">From discovery to door — under 2 minutes</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5 relative">
            {/* Connector line desktop */}
            <div className="hidden md:block absolute top-14 left-[calc(16.67%+28px)] right-[calc(16.67%+28px)] h-px"
              style={{ background: 'linear-gradient(90deg, #6C47FF, #FF6B35)' }} />

            {HOW_IT_WORKS.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.15 }}
                className="relative bg-white rounded-2xl p-7 border border-[#ECEAF8] text-center group hover:border-transparent transition-all duration-300"
                style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}
                whileHover={{ y: -4, boxShadow: `0 20px 60px ${s.color}15` }}>
                <div className="relative w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
                  style={{ background: `linear-gradient(135deg, ${s.color}20, ${s.color}10)`, border: `2px solid ${s.color}30` }}>
                  <s.icon size={26} style={{ color: s.color }} />
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full text-white text-[10px] font-black flex items-center justify-center shadow-lg"
                    style={{ background: s.color }}>{s.n}</span>
                </div>
                <h3 className="font-black text-lg text-[#1A1A2E] mb-2">{s.title}</h3>
                <p className="text-sm text-[#6B6B8A] leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          TRENDING
      ════════════════════════════════════════════ */}
      {(tl || (trendingData && trendingData.length > 0)) && (
        <section className="py-16 bg-white">
          <div className="container-app">
            <div className="flex items-end justify-between mb-8">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1.5 h-6 rounded-full bg-[#6C47FF]" />
                  <TrendingUp size={14} className="text-[#6C47FF]" />
                  <span className="text-xs font-black text-[#6C47FF] uppercase tracking-widest">Trending</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-black text-[#1A1A2E]">Everyone's Going</h2>
              </div>
              <a href="/events?sort=popular" className="hidden md:flex items-center gap-1.5 text-sm font-bold text-[#6C47FF] hover:gap-3 transition-all">
                View all <ArrowRight size={15} />
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {tl
                ? Array(4).fill(0).map((_, i) => <EventCardSkeleton key={i} />)
                : trendingData?.slice(0, 8).map((e) => <EventCard key={e._id} event={e} compact />)
              }
            </div>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════
          TESTIMONIALS
      ════════════════════════════════════════════ */}
      <section className="py-20">
        <div className="container-app">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-1.5 h-6 rounded-full bg-[#FFD700]" />
              <Star size={14} className="text-[#FFD700] fill-[#FFD700]" />
              <span className="text-xs font-black text-[#FFD700] uppercase tracking-widest">Reviews</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-[#1A1A2E]">Loved by India</h2>
            <p className="text-[#6B6B8A] mt-2">Real people, real events, real experiences</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="bg-white rounded-2xl p-6 border border-[#ECEAF8] hover:border-transparent transition-all duration-300 relative overflow-hidden"
                style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}
                whileHover={{ y: -4, boxShadow: `0 20px 60px ${t.color}12` }}>
                {/* Accent */}
                <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl" style={{ background: t.color }} />
                <div className="flex gap-0.5 mb-4 pt-2">
                  {Array(t.rating).fill(0).map((_, j) => <Star key={j} size={14} className="text-[#FFD700] fill-[#FFD700]" />)}
                </div>
                <p className="text-sm text-[#6B6B8A] leading-relaxed mb-5">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${t.color}, ${t.color}88)` }}>
                    {t.initials}
                  </div>
                  <div>
                    <p className="font-black text-sm text-[#1A1A2E]">{t.name}</p>
                    <p className="text-xs text-[#9B9BB5]">{t.role} · {t.city}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          ORGANIZER CTA
      ════════════════════════════════════════════ */}
      <section className="py-16">
        <div className="container-app">
          <div className="relative rounded-3xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #1A0D35 0%, #0D1A2E 50%, #1A0D35 100%)' }}>
            {/* BG dots */}
            <div className="absolute inset-0 opacity-10"
              style={{ backgroundImage: 'radial-gradient(circle, #6C47FF 1.5px, transparent 1.5px)', backgroundSize: '32px 32px' }} />
            {/* Orbs */}
            <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #6C47FF, transparent 70%)', filter: 'blur(40px)' }} />
            <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full opacity-15" style={{ background: 'radial-gradient(circle, #FF6B35, transparent 70%)', filter: 'blur(40px)' }} />

            <div className="relative px-8 md:px-16 py-14 text-center">
              <span className="inline-block px-4 py-1.5 rounded-full text-xs font-black text-white/60 glass mb-6">
                🎪 For Event Organizers
              </span>
              <h2 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
                Host Events.<br />
                <span style={{ background: 'linear-gradient(135deg, #8B6FFF, #FF6B35)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  Build Your Audience.
                </span>
              </h2>
              <p className="text-white/60 text-lg max-w-lg mx-auto mb-8 leading-relaxed">
                Reach thousands of locals in your city. Free to list. Just 5% on paid ticket sales.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a href="/register"
                  className="px-8 py-3.5 bg-white text-[#6C47FF] font-black rounded-2xl hover:bg-[#F0ECFF] transition-all hover:-translate-y-0.5 text-sm shadow-xl shadow-white/20 flex items-center gap-2">
                  Start Hosting Free <ArrowRight size={16} />
                </a>
                <a href="/events"
                  className="px-8 py-3.5 border-2 border-white/20 text-white font-bold rounded-2xl hover:border-white/40 hover:bg-white/5 transition-all text-sm flex items-center gap-2">
                  Explore Events
                </a>
              </div>
              <div className="flex items-center justify-center gap-6 mt-8">
                {['No upfront cost', 'QR check-in included', 'Instant approval'].map((f) => (
                  <div key={f} className="flex items-center gap-1.5 text-white/40 text-xs font-semibold">
                    <div className="w-1 h-1 rounded-full bg-[#00D4AA]" />{f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}