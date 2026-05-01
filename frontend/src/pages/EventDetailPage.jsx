import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  MapPin, Calendar, Clock, Users, Share2, Heart, Minus, Plus,
  ExternalLink, CheckCircle, AlertCircle, ChevronRight, Star, Shield, X, Loader2
} from 'lucide-react';
import { EventCardSkeleton, Badge, StarRating, Modal } from '../components/common/PageLoader';
import EventCard from '../components/events/EventCard';
import { eventAPI, bookingAPI } from '../api';
import { formatDate, formatCurrency, getCloudinaryUrl, getErrorMessage } from '../utils';
import { CATEGORIES } from '../constants';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

export default function EventDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [selectedTickets, setSelectedTickets] = useState({});
  const [bookingStep, setBookingStep] = useState(null); // null | 'select' | 'processing' | 'success'
  const [bookingResult, setBookingResult] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['event', slug],
    queryFn: async () => { const { data } = await eventAPI.getBySlug(slug); return data.data; },
    enabled: !!slug,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['eventReviews', slug],
    queryFn: async () => { const { data } = await eventAPI.getReviews(slug, { limit: 5 }); return data; },
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen pt-16">
        <div className="h-72 bg-gray-200 animate-pulse" />
        <div className="container-app py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="h-8 bg-gray-200 rounded animate-pulse w-3/4" />
              <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.event) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Event not found</h2>
          <Link to="/events" className="btn-primary">Browse Events</Link>
        </div>
      </div>
    );
  }

  const { event, ratingStats, relatedEvents } = data;
  const category = CATEGORIES.find((c) => c.id === event.category);
  const totalSelected = Object.values(selectedTickets).reduce((s, q) => s + q, 0);
  const totalPrice = event.ticketTypes?.reduce((sum, tt) => sum + ((selectedTickets[tt._id] || 0) * tt.price), 0) || 0;

  const handleQuantityChange = (ticketTypeId, delta, max) => {
    setSelectedTickets((prev) => {
      const current = prev[ticketTypeId] || 0;
      const next = Math.max(0, Math.min(max, current + delta));
      if (next === 0) { const { [ticketTypeId]: _, ...rest } = prev; return rest; }
      return { ...prev, [ticketTypeId]: next };
    });
  };

  const handleBookNow = () => {
    if (!isAuthenticated) { toast.error('Please sign in to book tickets'); navigate('/login'); return; }
    if (totalSelected === 0) { toast.error('Please select at least one ticket'); return; }
    setBookingStep('select');
  };

  const handleConfirmBooking = async () => {
    setBookingStep('processing');
    try {
      const tickets = Object.entries(selectedTickets).map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }));
      const { data: initData } = await bookingAPI.initiate({ eventId: event._id, tickets });

      if (totalPrice === 0) {
        // Free event
        setBookingResult(initData.data.booking);
        setBookingStep('success');
        return;
      }

      // Razorpay checkout
      const options = {
        key: initData.data.keyId,
        amount: initData.data.amount * 100,
        currency: 'INR',
        name: 'LocalFest',
        description: event.title,
        order_id: initData.data.razorpayOrderId,
        image: '/favicon.svg',
        prefill: { name: user.name, email: user.email, contact: user.phone || '' },
        theme: { color: '#6C47FF' },
        handler: async (response) => {
          try {
            const { data: verifyData } = await bookingAPI.verify({
              bookingId: initData.data.bookingId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setBookingResult(verifyData.data.booking);
            setBookingStep('success');
          } catch (err) {
            toast.error(getErrorMessage(err));
            setBookingStep('select');
          }
        },
        modal: { ondismiss: () => setBookingStep('select') },
      };

      if (!window.Razorpay) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        document.head.appendChild(script);
        script.onload = () => new window.Razorpay(options).open();
      } else {
        new window.Razorpay(options).open();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBookingStep('select');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: event.title, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const coverUrl = event.coverImage?.url
    ? getCloudinaryUrl(event.coverImage.url, { width: 1400, height: 600 })
    : 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1400&h=600&fit=crop';

  return (
    <div className="min-h-screen pt-16">
      {/* ─── Hero Image ─────────────────────────────────── */}
      <div className="relative h-72 md:h-96 overflow-hidden">
        <img src={coverUrl} alt={event.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        {event.isFeatured && (
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1.5 bg-secondary rounded-full text-white text-xs font-bold">⚡ Featured</span>
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-sm font-medium mb-2">
              {category?.emoji} {category?.label}
            </span>
            <h1 className="text-2xl md:text-4xl font-bold text-white">{event.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleShare} className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors">
              <Share2 size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="container-app py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* ─── Main Content ─────────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">
            {/* Key info */}
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { icon: Calendar, label: 'Date', value: formatDate(event.startDate, 'EEE, dd MMM yyyy') },
                { icon: Clock, label: 'Time', value: `${event.startTime} – ${event.endTime}` },
                { icon: MapPin, label: 'Venue', value: `${event.venue.name}, ${event.venue.city}` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-white rounded-xl p-4 shadow-card flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <Icon size={18} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-text-hint font-medium mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-text-primary">{value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl p-6 shadow-card">
              <h2 className="font-bold text-lg mb-4">About this Event</h2>
              <div
                className="prose prose-sm max-w-none text-text-muted leading-relaxed"
                dangerouslySetInnerHTML={{ __html: event.description }}
              />
            </div>

            {/* Ticket types (mobile view) */}
            <div className="lg:hidden">
              <TicketPanel event={event} selectedTickets={selectedTickets} handleQuantityChange={handleQuantityChange}
                totalSelected={totalSelected} totalPrice={totalPrice} handleBookNow={handleBookNow} />
            </div>

            {/* Reviews */}
            {ratingStats && (
              <div className="bg-white rounded-2xl p-6 shadow-card">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-bold text-lg">Reviews</h2>
                  <div className="flex items-center gap-2">
                    <StarRating rating={Math.round(ratingStats.avgRating)} size={18} />
                    <span className="font-bold text-text-primary">{ratingStats.avgRating?.toFixed(1)}</span>
                    <span className="text-text-hint text-sm">({ratingStats.totalReviews})</span>
                  </div>
                </div>

                {/* Rating distribution */}
                <div className="space-y-2 mb-6">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingStats[['', 'oneStar', 'twoStars', 'threeStars', 'fourStars', 'fiveStars'][star]] || 0;
                    const pct = ratingStats.totalReviews > 0 ? (count / ratingStats.totalReviews) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-4 text-right text-text-hint">{star}</span>
                        <Star size={11} className="text-amber-400 fill-amber-400 flex-shrink-0" />
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-6 text-text-hint">{count}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-4">
                  {reviewsData?.data?.reviews?.map((review) => (
                    <div key={review._id} className="border-b border-[var(--border)] pb-4 last:border-0 last:pb-0">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {review.user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm">{review.user?.name}</span>
                            {review.isVerifiedAttendee && (
                              <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium">
                                <CheckCircle size={10} /> Verified
                              </span>
                            )}
                          </div>
                          <StarRating rating={review.rating} size={12} />
                          <p className="text-sm text-text-muted mt-1.5 line-clamp-3">{review.body}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Related events */}
            {relatedEvents?.length > 0 && (
              <div>
                <h2 className="font-bold text-lg mb-4">You might also like</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {relatedEvents.slice(0, 4).map((e) => <EventCard key={e._id} event={e} compact />)}
                </div>
              </div>
            )}
          </div>

          {/* ─── Sticky Sidebar ─────────────────────────── */}
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <TicketPanel event={event} selectedTickets={selectedTickets} handleQuantityChange={handleQuantityChange}
                totalSelected={totalSelected} totalPrice={totalPrice} handleBookNow={handleBookNow} />
            </div>
          </div>
        </div>
      </div>

      {/* ─── Mobile sticky bottom bar ─────────────────── */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[var(--border)] px-4 py-3 z-40">
        <div className="flex items-center justify-between">
          <div>
            {totalSelected > 0 ? (
              <>
                <p className="text-xs text-text-hint">{totalSelected} ticket{totalSelected > 1 ? 's' : ''}</p>
                <p className="font-bold text-primary">{totalPrice === 0 ? 'Free' : formatCurrency(totalPrice)}</p>
              </>
            ) : (
              <p className="text-text-muted text-sm">Select tickets above</p>
            )}
          </div>
          <button onClick={handleBookNow} disabled={totalSelected === 0} className="btn-primary px-6">
            {totalPrice === 0 ? 'Book Free' : 'Proceed to Pay'}
          </button>
        </div>
      </div>

      {/* ─── Booking Modal ─────────────────────────────── */}
      <AnimatePresence>
        {bookingStep && (
          <Modal isOpen={!!bookingStep} onClose={() => bookingStep !== 'processing' && setBookingStep(null)}
            title={bookingStep === 'success' ? null : 'Confirm Booking'} maxWidth="max-w-md">

            {bookingStep === 'select' && (
              <div className="p-6">
                <div className="bg-surface rounded-xl p-4 mb-4">
                  <p className="font-semibold text-sm mb-1">{event.title}</p>
                  <p className="text-xs text-text-muted">{formatDate(event.startDate)} • {event.startTime}</p>
                </div>
                <div className="space-y-3 mb-6">
                  {Object.entries(selectedTickets).map(([id, qty]) => {
                    const tt = event.ticketTypes.find((t) => t._id === id);
                    if (!tt || qty === 0) return null;
                    return (
                      <div key={id} className="flex items-center justify-between text-sm">
                        <span className="text-text-primary font-medium">{tt.name} × {qty}</span>
                        <span className="font-bold text-primary">{tt.price === 0 ? 'Free' : formatCurrency(tt.price * qty)}</span>
                      </div>
                    );
                  })}
                  <div className="h-px bg-[var(--border)]" />
                  <div className="flex items-center justify-between font-bold">
                    <span>Total</span>
                    <span className="text-primary text-lg">{totalPrice === 0 ? 'Free' : formatCurrency(totalPrice)}</span>
                  </div>
                  {totalPrice > 0 && (
                    <p className="text-xs text-text-hint">Platform fee of 5% is included in the price</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-green-600 mb-4">
                  <Shield size={12} /> <span>Secure payment via Razorpay</span>
                </div>
                <button onClick={handleConfirmBooking} className="btn-primary w-full py-3">
                  {totalPrice === 0 ? '✓ Confirm Free Booking' : `Pay ${formatCurrency(totalPrice)}`}
                </button>
              </div>
            )}

            {bookingStep === 'processing' && (
              <div className="p-12 text-center">
                <Loader2 size={40} className="text-primary animate-spin mx-auto mb-4" />
                <p className="font-semibold">Processing your booking...</p>
                <p className="text-text-muted text-sm mt-1">Please don't close this window</p>
              </div>
            )}

            {bookingStep === 'success' && bookingResult && (
              <div className="p-8 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-5">
                  <CheckCircle size={40} className="text-green-500" />
                </motion.div>
                <h3 className="text-2xl font-bold mb-2">You're in! 🎉</h3>
                <p className="text-text-muted mb-1">Booking confirmed</p>
                <p className="text-primary font-bold text-lg mb-6">{bookingResult.bookingId}</p>
                <p className="text-xs text-text-hint mb-6">Your QR ticket has been sent to your email and is available in your dashboard.</p>
                <div className="flex gap-3">
                  <button onClick={() => setBookingStep(null)} className="btn-secondary flex-1">Close</button>
                  <Link to={`/dashboard/bookings/${bookingResult.bookingId}`} className="btn-primary flex-1 text-center">
                    View Ticket
                  </Link>
                </div>
              </div>
            )}
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Ticket Panel component ───────────────────────────────────────────────────
function TicketPanel({ event, selectedTickets, handleQuantityChange, totalSelected, totalPrice, handleBookNow }) {
  const isSoldOut = event.ticketTypes?.every((t) => t.availableQuantity === 0 || !t.isActive);

  return (
    <div className="bg-white rounded-2xl shadow-card-hover overflow-hidden border border-[var(--border)]">
      <div className="p-5 border-b border-[var(--border)]">
        <p className="text-xs text-text-hint font-medium mb-1">Starting from</p>
        <p className="text-2xl font-bold text-primary">
          {event.ticketTypes?.some((t) => t.price === 0) ? 'Free' : formatCurrency(Math.min(...(event.ticketTypes?.map((t) => t.price) || [0])))}
        </p>
      </div>

      <div className="p-5">
        <h3 className="font-semibold text-sm mb-3">Select Tickets</h3>
        <div className="space-y-3">
          {event.ticketTypes?.filter((t) => t.isActive).map((tt) => (
            <div key={tt._id} className={`rounded-xl border-2 p-4 transition-all ${selectedTickets[tt._id] ? 'border-primary bg-primary-50' : 'border-[var(--border)]'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-text-primary">{tt.name}</p>
                  {tt.description && <p className="text-xs text-text-muted mt-0.5">{tt.description}</p>}
                  <p className="font-bold text-primary mt-1">{tt.price === 0 ? 'Free' : formatCurrency(tt.price)}</p>
                  <p className="text-xs text-text-hint mt-0.5">
                    {tt.availableQuantity === 0 ? (
                      <span className="text-red-500 font-medium">Sold Out</span>
                    ) : tt.availableQuantity <= 10 ? (
                      <span className="text-secondary font-medium">Only {tt.availableQuantity} left!</span>
                    ) : (
                      `${tt.availableQuantity} available`
                    )}
                  </p>
                </div>
                {tt.availableQuantity > 0 && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => handleQuantityChange(tt._id, -1, tt.maxPerPerson)}
                      className="w-8 h-8 rounded-full border-2 border-[var(--border)] flex items-center justify-center hover:border-primary hover:text-primary transition-colors disabled:opacity-40"
                      disabled={!selectedTickets[tt._id]}>
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center font-bold text-sm">{selectedTickets[tt._id] || 0}</span>
                    <button onClick={() => handleQuantityChange(tt._id, 1, Math.min(tt.maxPerPerson, tt.availableQuantity))}
                      className="w-8 h-8 rounded-full border-2 border-[var(--border)] flex items-center justify-center hover:border-primary hover:text-primary transition-colors disabled:opacity-40"
                      disabled={(selectedTickets[tt._id] || 0) >= Math.min(tt.maxPerPerson, tt.availableQuantity)}>
                      <Plus size={14} />
                    </button>
                  </div>
                )}
              </div>
              {tt.perks?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {tt.perks.map((perk, i) => (
                    <span key={i} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-medium">{perk}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {totalSelected > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--border)]">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm text-text-muted">{totalSelected} ticket{totalSelected > 1 ? 's' : ''}</span>
              <span className="font-bold text-primary">{totalPrice === 0 ? 'Free' : formatCurrency(totalPrice)}</span>
            </div>
          </div>
        )}

        <button
          onClick={handleBookNow}
          disabled={isSoldOut || totalSelected === 0}
          className="btn-primary w-full py-3 mt-4"
        >
          {isSoldOut ? 'Sold Out' : totalSelected === 0 ? 'Select Tickets' : totalPrice === 0 ? '✓ Book Free Tickets' : `Book for ${formatCurrency(totalPrice)}`}
        </button>

        <div className="flex items-center justify-center gap-1.5 mt-3 text-xs text-text-hint">
          <Shield size={11} />
          <span>Secure & instant booking</span>
        </div>
      </div>
    </div>
  );
}
