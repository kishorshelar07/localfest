import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, MapPin, Calendar, Clock, Zap, Tag, Users } from 'lucide-react';
import { formatDate, formatCurrency, getCloudinaryUrl, cn } from '../../utils';
import { CATEGORIES } from '../../constants';
import { useSaveEvent } from '../../hooks';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  music: '#8B5CF6', comedy: '#F59E0B', workshop: '#3B82F6', food: '#10B981',
  sports: '#EF4444', art: '#EC4899', cultural: '#6366F1', networking: '#14B8A6',
  kids: '#F97316', fitness: '#22C55E', tech: '#0EA5E9', other: '#6B7280',
};

export default function EventCard({ event, compact = false }) {
  const [saved, setSaved]       = useState(false);
  const [heartBeat, setHeartBeat] = useState(false);
  const { saveMutation, unsaveMutation, isAuthenticated } = useSaveEvent();

  const category  = CATEGORIES.find((c) => c.id === event.category);
  const catColor  = CATEGORY_COLORS[event.category] || '#6C47FF';
  const available = event.ticketTypes?.reduce((s, t) => s + (t.availableQuantity || 0), 0) ?? 0;
  const capacity  = event.totalCapacity || 1;
  const soldPct   = Math.round(((capacity - available) / capacity) * 100);
  const isSoldOut = available === 0 && event.totalTicketsSold > 0;
  const almostFull = soldPct >= 80 && !isSoldOut;
  const minPrice  = event.ticketTypes?.length
    ? Math.min(...event.ticketTypes.filter((t) => t.isActive !== false).map((t) => t.price))
    : 0;

  const cover = event.coverImage?.url
    ? getCloudinaryUrl(event.coverImage.url, { width: 600, height: 400 })
    : `https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop&q=80`;

  const handleSave = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!isAuthenticated) { toast.error('Sign in to save events'); return; }
    setHeartBeat(true);
    setTimeout(() => setHeartBeat(false), 600);
    if (saved) { unsaveMutation.mutate(event._id); setSaved(false); }
    else        { saveMutation.mutate(event._id);  setSaved(true);  }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="group relative bg-white rounded-2xl overflow-hidden card-hover cursor-pointer"
      style={{ border: '1px solid #ECEAF8', boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}
    >
      <Link to={`/events/${event.slug}`} className="block">
        {/* ── Image ─────────────────────────────── */}
        <div className={`relative overflow-hidden ${compact ? 'h-40' : 'h-48'}`}>
          <img src={cover} alt={event.title} loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />

          {/* Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          {/* Top badges */}
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {/* Category */}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-xs font-bold shadow-sm" style={{ color: catColor }}>
                <span>{category?.emoji}</span>
                <span>{category?.label}</span>
              </span>
              {/* Featured */}
              {event.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#FF6B35] text-white text-xs font-bold shadow-sm">
                  <Zap size={9} fill="white" />Featured
                </span>
              )}
            </div>

            {/* Save button */}
            <button onClick={handleSave}
              className="w-8 h-8 rounded-full bg-white/95 shadow-md flex items-center justify-center flex-shrink-0 hover:bg-white transition-all hover:scale-110 active:scale-95">
              <motion.div animate={heartBeat ? { scale: [1, 1.5, 1] } : {}} transition={{ duration: 0.4 }}>
                <Heart size={14} className={cn('transition-all', saved ? 'fill-red-500 text-red-500' : 'text-gray-400')} />
              </motion.div>
            </button>
          </div>

          {/* Bottom info on image */}
          <div className="absolute bottom-3 left-3 right-3">
            {isSoldOut && (
              <div className="absolute inset-0 -bottom-3 -left-3 -right-3 bg-black/50 flex items-center justify-center">
                <span className="px-4 py-1.5 bg-white rounded-full text-sm font-black text-[#1A1A2E] shadow-lg">Sold Out</span>
              </div>
            )}
            {almostFull && !isSoldOut && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF6B35] text-white text-xs font-bold">
                <Users size={10} />Only {available} left!
              </span>
            )}
          </div>
        </div>

        {/* ── Content ───────────────────────────── */}
        <div className="p-4">
          {/* Title */}
          <h3 className={`font-bold text-[#1A1A2E] line-clamp-2 leading-snug mb-2.5 group-hover:text-[#6C47FF] transition-colors ${compact ? 'text-sm' : 'text-[15px]'}`}>
            {event.title}
          </h3>

          {/* Meta info */}
          <div className="space-y-1.5 mb-3">
            <div className="flex items-center gap-2 text-[#6B6B8A] text-xs font-medium">
              <div className="w-4 h-4 rounded-full bg-[#F0ECFF] flex items-center justify-center flex-shrink-0">
                <Calendar size={9} className="text-[#6C47FF]" />
              </div>
              <span>{formatDate(event.startDate, 'EEE, dd MMM')} · {event.startTime}</span>
            </div>
            <div className="flex items-center gap-2 text-[#6B6B8A] text-xs font-medium">
              <div className="w-4 h-4 rounded-full bg-[#F0ECFF] flex items-center justify-center flex-shrink-0">
                <MapPin size={9} className="text-[#6C47FF]" />
              </div>
              <span className="truncate">{event.venue?.name}, {event.venue?.city}</span>
            </div>
          </div>

          {/* Availability bar */}
          {capacity > 0 && !isSoldOut && (
            <div className="mb-3">
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-1000 ${soldPct >= 80 ? 'bg-gradient-to-r from-[#FF6B35] to-[#FFD700]' : 'bg-gradient-to-r from-[#6C47FF] to-[#8B6FFF]'}`}
                  style={{ width: `${soldPct}%` }} />
              </div>
            </div>
          )}

          {/* Price + CTA */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div>
              {minPrice === 0 ? (
                <div className="flex items-center gap-1">
                  <span className="text-xs px-2 py-0.5 bg-green-50 text-green-700 font-bold rounded-full">FREE</span>
                </div>
              ) : (
                <div className="flex items-baseline gap-1">
                  <span className="text-[10px] text-[#9B9BB5] font-medium">from</span>
                  <span className="text-base font-black text-[#6C47FF]">{formatCurrency(minPrice)}</span>
                </div>
              )}
            </div>
            <span className={`inline-flex items-center justify-center px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              isSoldOut
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-[#6C47FF] text-white group-hover:shadow-lg group-hover:shadow-[#6C47FF]/30 group-hover:-translate-y-0.5'
            }`}>
              {isSoldOut ? 'Sold Out' : 'Book Now'}
            </span>
          </div>
        </div>
      </Link>

      {/* Colored accent bar at bottom */}
      <div className="h-0.5 w-0 group-hover:w-full transition-all duration-500 rounded-full mx-4 mb-0"
        style={{ background: `linear-gradient(90deg, ${catColor}, ${catColor}88)` }} />
    </motion.div>
  );
}