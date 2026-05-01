import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Ticket, Users, CheckCircle, AlertCircle,
  Loader2, ChevronLeft, BarChart3, Search, IndianRupee
} from 'lucide-react';
import { organizerAPI } from '../../api';
import { formatCurrency, formatDate, getErrorMessage } from '../../utils';
import { Skeleton, EmptyState } from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── EVENT ANALYTICS ──────────────────────────────────────────────────────────
export function EventAnalytics() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['eventAnalytics', id],
    queryFn: async () => { const { data } = await organizerAPI.getAnalytics(id); return data.data; },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <div className="grid grid-cols-2 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const rev = data?.revenue || {};
  const chk = data?.checkInStats || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/organizer-dashboard/events" className="text-text-muted hover:text-text-primary">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Event Analytics</h1>
      </div>
      {data?.event && <p className="font-semibold text-lg text-text-primary">{data.event.title}</p>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Tickets Sold', value: data?.event?.totalTicketsSold || 0, sub: `of ${data?.event?.totalCapacity || 0} total`, color: 'text-primary' },
          { label: 'Gross Revenue', value: formatCurrency(rev.totalRevenue || 0), color: 'text-green-600' },
          { label: 'Your Earnings', value: formatCurrency(rev.organizerRevenue || 0), sub: 'After 5% platform fee', color: 'text-primary' },
          { label: 'Check-in Rate', value: `${chk.rate || 0}%`, sub: `${chk.scanned || 0} / ${chk.total || 0} scanned`, color: 'text-secondary' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl shadow-card p-5">
            <p className="text-text-hint text-xs font-medium mb-1 uppercase tracking-wide">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            {s.sub && <p className="text-xs text-text-hint mt-1">{s.sub}</p>}
          </div>
        ))}
      </div>

      {data?.ticketBreakdown?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-card p-5">
          <h3 className="font-bold mb-4">Ticket Breakdown</h3>
          <div className="space-y-3">
            {data.ticketBreakdown.map((t) => (
              <div key={t._id} className="flex items-center gap-3">
                <p className="text-sm font-medium w-32 flex-shrink-0 text-text-muted truncate">{t._id}</p>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${data.event?.totalTicketsSold > 0 ? (t.quantity / data.event.totalTicketsSold) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-sm font-semibold w-16 text-right text-text-muted">{t.quantity} sold</span>
                <span className="text-sm text-primary font-bold w-24 text-right">{formatCurrency(t.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data?.dailySales?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-card p-5">
          <h3 className="font-bold mb-4">Daily Sales</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-hint text-xs border-b border-[var(--border)]">
                  <th className="pb-2 text-left font-semibold">Date</th>
                  <th className="pb-2 text-right font-semibold">Bookings</th>
                  <th className="pb-2 text-right font-semibold">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.dailySales.map((d) => (
                  <tr key={d._id} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2.5 text-text-muted">{d._id}</td>
                    <td className="py-2.5 text-right font-medium">{d.count}</td>
                    <td className="py-2.5 text-right font-bold text-primary">{formatCurrency(d.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ATTENDEES ────────────────────────────────────────────────────────────────
export function Attendees() {
  const { id } = useParams();
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['attendees', id],
    queryFn: async () => { const { data } = await organizerAPI.getAttendees(id, { limit: 100 }); return data; },
  });

  const attendees = data?.data?.attendees || [];
  const checkedIn = data?.data?.checkedInCount || 0;
  const total = data?.pagination?.totalItems || 0;

  const filtered = searchTerm
    ? attendees.filter((b) =>
        b.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.bookingId?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : attendees;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/organizer-dashboard/events" className="text-text-muted hover:text-text-primary">
          <ChevronLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Attendees</h1>
        <div className="ml-auto flex items-center gap-2">
          <div className="text-right">
            <p className="text-xs text-text-hint">Checked In</p>
            <p className="font-bold text-primary">{checkedIn} / {total}</p>
          </div>
          <div className="w-12 h-12 rounded-full border-4 border-primary flex items-center justify-center">
            <span className="text-xs font-bold text-primary">
              {total > 0 ? Math.round((checkedIn / total) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-hint" />
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name, email or booking ID..."
          className="input-field pl-9 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState type="bookings" title="No attendees found" description="Bookings will appear here once people register." />
      ) : (
        <div className="space-y-2">
          {filtered.map((booking) => (
            <motion.div
              key={booking._id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`bg-white rounded-xl p-4 shadow-card flex items-center gap-3 border-l-4 ${
                booking.tickets?.some((t) => t.isScanned) ? 'border-green-400' : 'border-transparent'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {booking.user?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-text-primary">{booking.user?.name}</p>
                <p className="text-xs text-text-muted truncate">{booking.user?.email}</p>
                <p className="text-xs text-text-hint mt-0.5">
                  {booking.tickets?.reduce((s, t) => s + t.quantity, 0)} ticket(s) •{' '}
                  {booking.totalAmount === 0 ? 'Free' : formatCurrency(booking.totalAmount)}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs font-bold text-primary">{booking.bookingId}</p>
                {booking.tickets?.some((t) => t.isScanned) ? (
                  <span className="flex items-center gap-1 text-xs text-green-600 font-medium mt-1">
                    <CheckCircle size={11} /> Checked In
                  </span>
                ) : (
                  <span className="text-xs text-text-hint mt-1 block">Not checked in</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── QR CHECK-IN ──────────────────────────────────────────────────────────────
export function CheckIn() {
  const [manualCode, setManualCode] = useState('');
  const [eventId, setEventId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanCount, setScanCount] = useState(0);

  const handleCheckIn = async (code) => {
    if (!eventId.trim()) { toast.error('Please enter the Event ID first'); return; }
    if (!code?.trim()) { toast.error('Please enter a QR code'); return; }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await organizerAPI.checkIn(eventId.trim(), code.trim());
      setResult({ success: true, ...data.data, message: data.message });
      setScanCount((c) => c + 1);
      toast.success(data.message);
    } catch (err) {
      const msg = err?.response?.data?.message || getErrorMessage(err);
      setResult({ success: false, message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setManualCode('');
  };

  return (
    <div className="max-w-md mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl">QR Check-in</h1>
        {scanCount > 0 && (
          <div className="text-right">
            <p className="text-xs text-text-hint">Scanned today</p>
            <p className="font-bold text-primary text-lg">{scanCount}</p>
          </div>
        )}
      </div>

      {/* Event ID */}
      <div className="bg-white rounded-2xl shadow-card p-5">
        <label className="input-label">Event ID *</label>
        <input
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          placeholder="Paste your MongoDB event _id here"
          className="input-field font-mono text-sm"
        />
        <p className="text-xs text-text-hint mt-1.5">
          Copy from your event URL or dashboard events list
        </p>
      </div>

      {/* Manual QR Entry */}
      <div className="bg-white rounded-2xl shadow-card p-5">
        <h2 className="font-bold mb-1">Enter QR Code</h2>
        <p className="text-text-muted text-sm mb-4">
          Type or paste the QR code string from the attendee's ticket
        </p>
        <div className="flex gap-2">
          <input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCheckIn(manualCode)}
            placeholder="LF-xxxxxxxx-LF-xxxxxxxx-0-HASH"
            className="input-field flex-1 font-mono text-xs"
          />
          <button
            onClick={() => handleCheckIn(manualCode)}
            disabled={loading || !manualCode.trim() || !eventId.trim()}
            className="btn-primary px-4 flex-shrink-0"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </div>
      </div>

      {/* Result Card */}
      {result && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`rounded-2xl p-6 text-center border-2 ${
            result.success
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          {result.success ? (
            <>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3"
              >
                <CheckCircle size={36} className="text-green-500" />
              </motion.div>
              <p className="font-bold text-xl text-green-700 mb-3">{result.message}</p>
              {result.attendee && (
                <div className="bg-white rounded-xl p-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-green-200 flex items-center justify-center text-green-700 font-bold text-xl mx-auto mb-2">
                    {result.attendee.name?.[0]?.toUpperCase()}
                  </div>
                  <p className="font-bold text-text-primary text-lg">{result.attendee.name}</p>
                  <p className="text-text-muted text-sm">{result.attendee.email}</p>
                  {result.ticketType && (
                    <span className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                      {result.ticketType}
                    </span>
                  )}
                  {result.bookingId && (
                    <p className="text-text-hint text-xs mt-2">Booking: {result.bookingId}</p>
                  )}
                </div>
              )}
              <button onClick={reset} className="px-6 py-2.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-colors">
                ✓ Next Attendee
              </button>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertCircle size={36} className="text-red-500" />
              </div>
              <p className="font-bold text-red-700 text-lg mb-4">{result.message}</p>
              <button onClick={reset} className="px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors">
                Try Again
              </button>
            </>
          )}
        </motion.div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800">
        <p className="font-bold mb-1">📱 Pro Tip</p>
        <p>Ask attendees to show their ticket QR code. The QR text appears below the QR image on their ticket screen. You can also use a USB barcode scanner — it auto-submits on Enter.</p>
      </div>
    </div>
  );
}

// ─── PAYOUTS ──────────────────────────────────────────────────────────────────
export function OrganizerPayouts() {
  const queryClient = useQueryClient();
  const [selectedEvents, setSelectedEvents] = useState([]);

  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['myEvents', 'completed'],
    queryFn: async () => {
      const { data } = await organizerAPI.getMyEvents({ status: 'completed', limit: 50 });
      return data;
    },
  });

  const completedEvents = eventsData?.data?.events || [];

  const payoutMutation = useMutation({
    mutationFn: () => organizerAPI.requestPayout(selectedEvents),
    onSuccess: () => {
      toast.success('Payout request submitted! Admin will process within 3–5 business days.');
      setSelectedEvents([]);
      queryClient.invalidateQueries(['myEvents']);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const toggleEvent = (id) =>
    setSelectedEvents((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );

  const estimatedTotal = completedEvents
    .filter((e) => selectedEvents.includes(e._id))
    .reduce((sum, e) => {
      const minPrice = e.ticketTypes?.length > 0
        ? Math.min(...e.ticketTypes.map((t) => t.price))
        : 0;
      return sum + (e.totalTicketsSold * minPrice * 0.95);
    }, 0);

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-2xl">Payouts</h1>

      {/* Summary banner */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-white/75 text-sm font-medium mb-1">Completed Events</p>
            <p className="text-4xl font-bold">{completedEvents.length}</p>
            <p className="text-white/60 text-xs mt-1">eligible for payout</p>
          </div>
          {selectedEvents.length > 0 && (
            <div className="text-right">
              <p className="text-white/75 text-sm">Selected Payout</p>
              <p className="text-2xl font-bold">≈ {formatCurrency(estimatedTotal)}</p>
              <p className="text-white/60 text-xs">95% of ticket sales</p>
            </div>
          )}
        </div>
      </div>

      {/* How it works */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <p className="font-bold mb-1">💡 How payouts work</p>
        <p>Select completed events below and request a payout. Our admin team will process it within 3–5 business days to your registered bank account or UPI.</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : completedEvents.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-card p-10 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <IndianRupee size={28} className="text-text-hint" />
          </div>
          <p className="font-semibold text-text-primary mb-1">No completed events yet</p>
          <p className="text-text-muted text-sm">Events become eligible for payout after they end and are marked complete.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {completedEvents.map((event) => {
              const isSelected = selectedEvents.includes(event._id);
              const minPrice = event.ticketTypes?.length > 0
                ? Math.min(...event.ticketTypes.map((t) => t.price))
                : 0;
              const estimatedPayout = event.totalTicketsSold * minPrice * 0.95;

              return (
                <div
                  key={event._id}
                  onClick={() => toggleEvent(event._id)}
                  className={`bg-white rounded-xl p-4 shadow-card cursor-pointer border-2 transition-all ${
                    isSelected
                      ? 'border-primary bg-primary-50'
                      : 'border-[var(--border)] hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                      isSelected ? 'bg-primary border-primary' : 'border-gray-300'
                    }`}>
                      {isSelected && <CheckCircle size={12} className="text-white fill-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate text-text-primary">{event.title}</p>
                      <p className="text-xs text-text-muted">
                        {formatDate(event.startDate, 'dd MMM yyyy')} •{' '}
                        {event.totalTicketsSold} tickets sold
                      </p>
                      <p className="text-xs text-text-hint mt-0.5">{event.venue?.city}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {estimatedPayout > 0 ? (
                        <>
                          <p className="font-bold text-green-600">{formatCurrency(estimatedPayout)}</p>
                          <p className="text-xs text-text-hint">estimated</p>
                        </>
                      ) : (
                        <p className="text-xs text-text-hint">Free event</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedEvents.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="sticky bottom-4 bg-white rounded-2xl shadow-card-hover border border-[var(--border)] p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-text-primary">
                    {selectedEvents.length} event{selectedEvents.length > 1 ? 's' : ''} selected
                  </p>
                  <p className="text-xs text-text-hint">Estimated payout: {formatCurrency(estimatedTotal)}</p>
                </div>
                <button onClick={() => setSelectedEvents([])} className="text-xs text-text-muted hover:text-red-500 transition-colors">
                  Clear
                </button>
              </div>
              <button
                onClick={() => payoutMutation.mutate()}
                disabled={payoutMutation.isPending}
                className="btn-primary w-full py-3"
              >
                {payoutMutation.isPending ? (
                  <><Loader2 size={16} className="animate-spin" /> Processing...</>
                ) : (
                  `Request Payout for ${selectedEvents.length} Event${selectedEvents.length > 1 ? 's' : ''}`
                )}
              </button>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
