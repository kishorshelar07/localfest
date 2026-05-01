import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Calendar, Download, QrCode, MapPin, Clock, CheckCircle, XCircle, RotateCcw, Bell, Heart, User, Camera, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { EventCardSkeleton, EmptyState, Badge, Skeleton, Avatar } from '../../components/common/PageLoader';
import EventCard from '../../components/events/EventCard';
import { userAPI, bookingAPI } from '../../api';
import { formatDate, formatCurrency, getErrorMessage, getCloudinaryUrl } from '../../utils';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { useState } from 'react';

const statusColors = { confirmed: 'success', cancelled: 'error', attended: 'primary' };

// ─── DASHBOARD OVERVIEW ────────────────────────────────────────────────────────
export function AttendeeDashboard() {
  const { user } = useAuthStore();
  const { data: bookingsData } = useQuery({
    queryKey: ['myBookings', { limit: 3 }],
    queryFn: async () => { const { data } = await userAPI.getMyBookings({ limit: 3 }); return data; },
  });

  const { data: savedData } = useQuery({
    queryKey: ['savedEvents', { limit: 4 }],
    queryFn: async () => { const { data } = await userAPI.getSavedEvents({ limit: 4 }); return data; },
  });

  const upcomingBookings = bookingsData?.data?.bookings?.filter((b) => b.bookingStatus === 'confirmed') || [];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-primary to-purple-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-1">Good to see you, {user?.name?.split(' ')[0]}! 👋</h1>
        <p className="text-white/75">Ready to discover your next local adventure?</p>
        <Link to="/events" className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-semibold transition-colors">
          Explore Events →
        </Link>
      </div>

      {/* Upcoming bookings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">Upcoming Tickets</h2>
          <Link to="/dashboard/bookings" className="text-sm text-primary font-medium hover:underline">View all</Link>
        </div>
        {upcomingBookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card p-8 text-center">
            <Calendar size={32} className="text-text-hint mx-auto mb-3" />
            <p className="font-semibold mb-1">No upcoming events</p>
            <p className="text-text-muted text-sm mb-4">Time to discover something amazing!</p>
            <Link to="/events" className="btn-primary text-sm py-2">Browse Events</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingBookings.map((booking) => (
              <Link key={booking._id} to={`/dashboard/bookings/${booking.bookingId}`}
                className="flex items-center gap-4 bg-white rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all">
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={booking.event?.coverImage?.url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=200'} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{booking.event?.title}</p>
                  <p className="text-xs text-text-muted mt-0.5">{formatDate(booking.event?.startDate)} • {booking.event?.startTime}</p>
                  <p className="text-xs text-text-hint">{booking.event?.venue?.city}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant={statusColors[booking.bookingStatus] || 'muted'}>{booking.bookingStatus}</Badge>
                  <QrCode size={16} className="text-text-hint" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Saved events preview */}
      {savedData?.data?.events?.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg">Saved Events</h2>
            <Link to="/dashboard/saved" className="text-sm text-primary font-medium hover:underline">View all</Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {savedData.data.events.slice(0, 2).map((event) => (
              <EventCard key={event._id} event={event} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── BOOKINGS ─────────────────────────────────────────────────────────────────
export function AttendeeBookings() {
  const [tab, setTab] = useState('all');
  const { data, isLoading } = useQuery({
    queryKey: ['myBookings', tab],
    queryFn: async () => {
      const params = tab !== 'all' ? { status: tab } : {};
      const { data } = await userAPI.getMyBookings(params);
      return data;
    },
  });

  const bookings = data?.data?.bookings || [];
  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'confirmed', label: 'Upcoming' },
    { id: 'attended', label: 'Past' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">My Bookings</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${tab === t.id ? 'bg-primary text-white' : 'bg-white text-text-muted hover:text-primary border border-[var(--border)]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : bookings.length === 0 ? (
        <EmptyState type="bookings" title="No bookings yet" description="Book tickets for events and they'll show up here." action={<Link to="/events" className="btn-primary">Discover Events</Link>} />
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <Link key={booking._id} to={`/dashboard/bookings/${booking.bookingId}`}
              className="flex items-start gap-4 bg-white rounded-2xl p-4 shadow-card hover:shadow-card-hover transition-all">
              <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
                <img src={booking.event?.coverImage?.url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=200'} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">{booking.event?.title}</p>
                <p className="text-xs text-text-muted mt-0.5">{formatDate(booking.event?.startDate, 'dd MMM yyyy')} • {booking.event?.startTime}</p>
                <p className="text-xs text-text-hint">{booking.event?.venue?.city} • Booking #{booking.bookingId}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant={statusColors[booking.bookingStatus] || 'muted'} className="capitalize">{booking.bookingStatus}</Badge>
                  {booking.totalAmount > 0 && <span className="text-xs font-semibold text-text-muted">{formatCurrency(booking.totalAmount)}</span>}
                  {booking.totalAmount === 0 && <span className="text-xs font-semibold text-green-600">Free</span>}
                </div>
              </div>
              <div className="flex-shrink-0">
                <QrCode size={20} className="text-text-hint" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── BOOKING DETAIL ────────────────────────────────────────────────────────────
export function BookingDetail() {
  const { bookingId } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => { const { data } = await bookingAPI.getBooking(bookingId); return data.data.booking; },
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 rounded-2xl" /></div>;
  if (!data) return <EmptyState title="Booking not found" />;

  const booking = data;
  const event = booking.event;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/dashboard/bookings" className="text-text-muted hover:text-text-primary">←</Link>
        <h1 className="font-bold text-xl">Booking #{booking.bookingId}</h1>
        <Badge variant={statusColors[booking.bookingStatus] || 'muted'} className="capitalize ml-auto">{booking.bookingStatus}</Badge>
      </div>

      {/* Event info */}
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        <div className="h-40 overflow-hidden">
          <img src={event?.coverImage?.url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800'} className="w-full h-full object-cover" />
        </div>
        <div className="p-5">
          <h2 className="font-bold text-lg mb-3">{event?.title}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { icon: Calendar, v: formatDate(event?.startDate, 'EEE, dd MMM yyyy') },
              { icon: Clock, v: `${event?.startTime} – ${event?.endTime}` },
              { icon: MapPin, v: `${event?.venue?.name}, ${event?.venue?.city}` },
            ].map(({ icon: Icon, v }) => (
              <div key={v} className="flex items-center gap-2 text-sm text-text-muted">
                <Icon size={14} className="text-primary flex-shrink-0" />
                <span>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QR Tickets */}
      <div>
        <h3 className="font-bold mb-3">Your Tickets ({booking.tickets?.length})</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {booking.tickets?.map((ticket, i) => (
            <div key={i} className={`bg-white rounded-2xl shadow-card p-5 text-center border-2 ${ticket.isScanned ? 'border-green-200 bg-green-50' : 'border-[var(--border)]'}`}>
              <p className="font-semibold mb-1">{ticket.ticketTypeName}</p>
              <p className="text-primary font-bold mb-3">{ticket.price === 0 ? 'Free' : formatCurrency(ticket.price)}</p>
              {ticket.qrCodeImage && (
                <img src={ticket.qrCodeImage} alt="QR Code" className="w-40 h-40 mx-auto rounded-xl mb-3" />
              )}
              <p className="text-xs text-text-hint font-mono break-all">{ticket.qrCode?.slice(0, 30)}...</p>
              {ticket.isScanned && (
                <div className="flex items-center justify-center gap-1 mt-3 text-green-600 text-xs font-semibold">
                  <CheckCircle size={12} /> Checked in at {new Date(ticket.scannedAt).toLocaleTimeString('en-IN')}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Payment info */}
      <div className="bg-white rounded-2xl shadow-card p-5">
        <h3 className="font-bold mb-3">Payment Details</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-text-muted">Subtotal</span><span>{formatCurrency(booking.totalAmount)}</span></div>
          <div className="flex justify-between font-bold border-t border-[var(--border)] pt-2 mt-2">
            <span>Total Paid</span><span className="text-primary">{formatCurrency(booking.totalAmount)}</span>
          </div>
          {booking.razorpayPaymentId && (
            <p className="text-xs text-text-hint mt-2">Payment ID: {booking.razorpayPaymentId}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── SAVED EVENTS ─────────────────────────────────────────────────────────────
export function SavedEvents() {
  const { data, isLoading } = useQuery({
    queryKey: ['savedEvents'],
    queryFn: async () => { const { data } = await userAPI.getSavedEvents(); return data; },
  });
  const events = data?.data?.events || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Saved Events</h1>
      {isLoading ? (
        <div className="grid sm:grid-cols-2 gap-4">{Array(4).fill(0).map((_, i) => <EventCardSkeleton key={i} />)}</div>
      ) : events.length === 0 ? (
        <EmptyState type="saved" title="No saved events" description="Tap the heart on any event to save it for later." action={<Link to="/events" className="btn-primary">Explore Events</Link>} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {events.map((event) => <EventCard key={event._id} event={event} />)}
        </div>
      )}
    </div>
  );
}

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
export function Notifications() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => { const { data } = await userAPI.getNotifications(); return data; },
  });

  const markAllMutation = useMutation({
    mutationFn: () => userAPI.markAllRead(),
    onSuccess: () => { queryClient.invalidateQueries(['notifications']); toast.success('All marked as read'); },
  });

  const notifications = data?.data?.notifications || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-bold text-2xl">Notifications</h1>
        {data?.data?.unreadCount > 0 && (
          <button onClick={() => markAllMutation.mutate()} className="text-sm text-primary font-medium hover:underline">
            Mark all read
          </button>
        )}
      </div>
      {isLoading ? (
        <div className="space-y-3">{Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : notifications.length === 0 ? (
        <EmptyState title="No notifications" description="We'll notify you about bookings, events and more." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <motion.div key={n._id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              className={`bg-white rounded-xl p-4 shadow-card border-l-4 ${!n.isRead ? 'border-primary' : 'border-transparent'}`}>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.isRead ? 'bg-primary' : 'bg-gray-200'}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{n.title}</p>
                  <p className="text-text-muted text-xs mt-0.5">{n.message}</p>
                  <p className="text-text-hint text-xs mt-1">{formatDate(n.createdAt, 'dd MMM, HH:mm')}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── PROFILE ──────────────────────────────────────────────────────────────────
export function AttendeeProfile() {
  const { user, updateUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  const { register, handleSubmit, formState: { isSubmitting, isDirty } } = useForm({
    defaultValues: { name: user?.name, phone: user?.phone, city: user?.location?.city, state: user?.location?.state },
  });

  const onSubmit = async (values) => {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([k, v]) => v && formData.append(k, v));
      if (avatarFile) formData.append('avatar', avatarFile);
      const { data } = await userAPI.updateProfile(formData);
      updateUser(data.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be less than 5MB'); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Edit Profile</h1>
      <div className="bg-white rounded-2xl shadow-card p-6">
        {/* Avatar */}
        <div className="flex items-center gap-5 mb-8 pb-6 border-b border-[var(--border)]">
          <div className="relative">
            <Avatar src={avatarPreview || user?.avatar?.url} name={user?.name} size="xl" />
            <label className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary rounded-full flex items-center justify-center cursor-pointer hover:bg-primary-600 transition-colors">
              <Camera size={13} className="text-white" />
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </label>
          </div>
          <div>
            <p className="font-bold">{user?.name}</p>
            <p className="text-text-hint text-sm">{user?.email}</p>
            <p className="text-xs text-text-hint mt-1">JPG, PNG, WebP · Max 5MB</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="input-label">Full Name</label>
              <input {...register('name')} className="input-field" />
            </div>
            <div>
              <label className="input-label">Mobile Number</label>
              <input {...register('phone')} type="tel" placeholder="9876543210" className="input-field" />
            </div>
            <div>
              <label className="input-label">City</label>
              <input {...register('city')} placeholder="Pune" className="input-field" />
            </div>
            <div>
              <label className="input-label">State</label>
              <input {...register('state')} placeholder="Maharashtra" className="input-field" />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={isSubmitting} className="btn-primary px-8">
              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
