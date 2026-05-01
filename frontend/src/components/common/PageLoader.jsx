import { forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Search, Calendar, Heart, Package, X, Loader2 } from 'lucide-react';
import { cn } from '../../utils';

// ─── PAGE LOADER ──────────────────────────────────────────────────────────────
export default function PageLoader() {
  return (
    <div className="fixed inset-0 bg-[#F5F4FF] flex items-center justify-center z-50">
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-[#6C47FF] flex items-center justify-center shadow-2xl shadow-[#6C47FF]/40">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M13 2L4.09 12.26a1 1 0 0 0 .91 1.74H11l-1 8 8.91-10.26a1 1 0 0 0-.91-1.74H13l1-8z"/></svg>
          </div>
          <div className="absolute -inset-2 rounded-3xl border-2 border-[#6C47FF]/20 animate-ping" />
        </div>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.div key={i} className="w-2 h-2 rounded-full bg-[#6C47FF]"
              animate={{ y: [-5, 0, -5], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }} />
          ))}
        </div>
        <p className="text-sm font-bold text-[#6C47FF]/70 tracking-widest uppercase">Loading</p>
      </div>
    </div>
  );
}

// ─── SKELETON COMPONENTS ──────────────────────────────────────────────────────
export const Skeleton = ({ className }) => (
  <div className={cn('bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 rounded-xl animate-pulse', className)}
    style={{ backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
);

export const EventCardSkeleton = () => (
  <div className="bg-white rounded-2xl overflow-hidden border border-[#ECEAF8]" style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
    <Skeleton className="h-48 rounded-none" />
    <div className="p-4 space-y-3">
      <Skeleton className="h-4 w-24 rounded-full" />
      <Skeleton className="h-5 w-5/6" />
      <Skeleton className="h-5 w-4/6" />
      <Skeleton className="h-3.5 w-3/6" />
      <Skeleton className="h-3.5 w-2/6" />
      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-xl" />
      </div>
    </div>
  </div>
);

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────
const EMPTY_ICONS = {
  events: Calendar, search: Search, saved: Heart, bookings: Package, default: AlertCircle,
};

export const EmptyState = ({ type = 'default', title, description, action }) => {
  const Icon = EMPTY_ICONS[type] || EMPTY_ICONS.default;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-24 px-6 text-center">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-[#F0ECFF] flex items-center justify-center">
          <Icon size={40} className="text-[#6C47FF]/40" />
        </div>
        <div className="absolute inset-0 rounded-3xl bg-[#6C47FF]/5 blur-xl" />
      </div>
      <h3 className="text-xl font-black text-[#1A1A2E] mb-2">{title || 'Nothing here yet'}</h3>
      <p className="text-[#6B6B8A] text-sm max-w-xs mb-6 leading-relaxed">{description || 'Check back later for updates.'}</p>
      {action}
    </motion.div>
  );
};

// ─── BADGE ────────────────────────────────────────────────────────────────────
export const Badge = ({ children, variant = 'primary', className }) => {
  const styles = {
    primary: 'bg-[#F0ECFF] text-[#6C47FF]',
    success: 'bg-green-50 text-green-700',
    warning: 'bg-amber-50 text-amber-700',
    error:   'bg-red-50 text-red-600',
    muted:   'bg-gray-100 text-gray-500',
    purple:  'bg-purple-50 text-purple-700',
    orange:  'bg-orange-50 text-orange-700',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold', styles[variant] || styles.muted, className)}>
      {children}
    </span>
  );
};

// ─── MODAL ────────────────────────────────────────────────────────────────────
export const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!isOpen) return null;
  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-end md:items-center justify-center p-4"
        style={{ background: 'rgba(10,10,30,0.75)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full ${maxWidth} bg-white rounded-2xl overflow-hidden`}
          style={{ boxShadow: '0 40px 80px rgba(0,0,0,0.25)' }}>
          {title && (
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEAF8]">
              <h3 className="font-black text-[#1A1A2E]">{title}</h3>
              <button onClick={onClose} className="w-8 h-8 rounded-xl hover:bg-[#F5F4FF] flex items-center justify-center text-[#9B9BB5] hover:text-[#1A1A2E] transition-colors">
                <X size={16} />
              </button>
            </div>
          )}
          <div className="overflow-y-auto max-h-[85vh]">{children}</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// ─── STAR RATING ──────────────────────────────────────────────────────────────
export const StarRating = ({ rating = 0, max = 5, interactive, onRate, size = 16 }) => (
  <div className="flex items-center gap-0.5">
    {Array.from({ length: max }).map((_, i) => (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24"
        fill={i < Math.round(rating) ? '#FFD700' : 'none'}
        stroke={i < Math.round(rating) ? '#FFD700' : '#D1D5DB'}
        strokeWidth="1.5"
        className={interactive ? 'cursor-pointer hover:scale-125 transition-transform' : ''}
        onClick={() => interactive && onRate?.(i + 1)}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ))}
  </div>
);

// ─── INPUT FIELD ──────────────────────────────────────────────────────────────
export const InputField = forwardRef(({ label, error, hint, className, icon: Icon, ...props }, ref) => (
  <div className="w-full">
    {label && <label className="input-label">{label}</label>}
    <div className="relative">
      {Icon && <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9B9BB5]"><Icon size={16} /></div>}
      <input ref={ref} className={cn('input-field', Icon && 'pl-10', error && 'error', className)} {...props} />
    </div>
    {error && <p className="mt-1.5 text-xs text-red-500 font-semibold flex items-center gap-1"><AlertCircle size={11} />{error}</p>}
    {hint && !error && <p className="mt-1 text-xs text-[#9B9BB5]">{hint}</p>}
  </div>
));
InputField.displayName = 'InputField';

// ─── AVATAR ───────────────────────────────────────────────────────────────────
export const Avatar = ({ src, name, size = 'md' }) => {
  const sizes = { sm: 'w-8 h-8 text-xs rounded-xl', md: 'w-10 h-10 text-sm rounded-xl', lg: 'w-14 h-14 text-base rounded-2xl', xl: 'w-20 h-20 text-xl rounded-2xl' };
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?';
  if (src) return <img src={src} alt={name} className={cn('object-cover flex-shrink-0', sizes[size])} />;
  return (
    <div className={cn('bg-gradient-to-br from-[#6C47FF] to-[#FF6B35] flex items-center justify-center text-white font-black flex-shrink-0', sizes[size])}>
      {initials}
    </div>
  );
};

// ─── DIVIDER ──────────────────────────────────────────────────────────────────
export const Divider = ({ label }) => (
  <div className="flex items-center gap-3 my-5">
    <div className="flex-1 h-px bg-[#ECEAF8]" />
    {label && <span className="text-xs font-semibold text-[#9B9BB5] px-2">{label}</span>}
    <div className="flex-1 h-px bg-[#ECEAF8]" />
  </div>
);

// ─── STAT CARD ────────────────────────────────────────────────────────────────
export const StatCard = ({ icon: Icon, label, value, sub, color = '#6C47FF', delay = 0 }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="bg-white rounded-2xl p-5 border border-[#ECEAF8]"
    style={{ boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
    <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4 flex-shrink-0"
      style={{ background: `${color}15` }}>
      <Icon size={22} style={{ color }} />
    </div>
    <p className="text-2xl font-black text-[#1A1A2E] leading-none">{value}</p>
    <p className="text-sm font-semibold text-[#6B6B8A] mt-1">{label}</p>
    {sub && <p className="text-xs text-[#9B9BB5] mt-0.5">{sub}</p>}
  </motion.div>
);