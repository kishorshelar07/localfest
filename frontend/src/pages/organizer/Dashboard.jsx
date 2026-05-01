import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp, Ticket, IndianRupee, Calendar, Star, Plus, ChevronRight, Users, QrCode } from 'lucide-react';
import { organizerAPI } from '../../api';
import { formatCurrency, formatDate } from '../../utils';
import { Skeleton, Badge } from '../../components/common/PageLoader';

const StatCard = ({ icon: Icon, label, value, sub, color = 'primary', delay = 0 }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="bg-white rounded-2xl shadow-card p-5">
    <div className={`w-11 h-11 rounded-xl bg-${color}-50 flex items-center justify-center mb-3`}>
      <Icon size={22} className={`text-${color}`} />
    </div>
    <p className="text-2xl font-bold text-text-primary">{value}</p>
    <p className="text-text-muted text-sm mt-0.5">{label}</p>
    {sub && <p className="text-xs text-text-hint mt-1">{sub}</p>}
  </motion.div>
);

export default function OrganizerDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['organizerDashboard'],
    queryFn: async () => { const { data } = await organizerAPI.getDashboard(); return data.data; },
  });

  const stats = data?.stats;
  const recentBookings = data?.recentBookings || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl">Organizer Dashboard</h1>
        <Link to="/organizer-dashboard/events/new" className="btn-primary text-sm">
          <Plus size={16} /> Create Event
        </Link>
      </div>

      {/* Stats grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Calendar} label="Total Events" value={stats?.totalEvents || 0} sub={`${stats?.upcomingEvents} upcoming`} delay={0} />
          <StatCard icon={Ticket} label="Tickets Sold" value={(stats?.totalTicketsSold || 0).toLocaleString()} color="secondary" delay={0.1} />
          <StatCard icon={IndianRupee} label="Revenue Earned" value={formatCurrency(stats?.totalRevenue || 0)} sub="After platform fee" color="green" delay={0.2} />
          <StatCard icon={Star} label="Avg Rating" value={stats?.rating ? `${stats.rating}/5` : 'N/A'} sub={`${stats?.reviewCount || 0} reviews`} color="amber" delay={0.3} />
        </div>
      )}

      {/* Recent bookings */}
      <div className="bg-white rounded-2xl shadow-card p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg">Recent Bookings</h2>
          <Link to="/organizer-dashboard/events" className="text-sm text-primary font-medium hover:underline flex items-center gap-1">
            View events <ChevronRight size={14} />
          </Link>
        </div>
        {recentBookings.length === 0 ? (
          <div className="text-center py-8">
            <Users size={32} className="text-text-hint mx-auto mb-3" />
            <p className="text-text-muted text-sm">No bookings yet. Create an event to get started!</p>
            <Link to="/organizer-dashboard/events/new" className="btn-primary mt-4 text-sm">Create Your First Event</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-hint text-xs uppercase tracking-wider border-b border-[var(--border)]">
                  <th className="pb-3 text-left font-semibold">Attendee</th>
                  <th className="pb-3 text-left font-semibold">Event</th>
                  <th className="pb-3 text-left font-semibold">Date</th>
                  <th className="pb-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-surface transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {b.user?.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-text-primary">{b.user?.name}</p>
                          <p className="text-text-hint text-xs">{b.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-text-muted truncate max-w-[160px]">{b.event?.title}</td>
                    <td className="py-3 text-text-hint text-xs">{formatDate(b.createdAt, 'dd MMM')}</td>
                    <td className="py-3 text-right font-bold text-primary">
                      {b.totalAmount === 0 ? 'Free' : formatCurrency(b.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { icon: Plus, label: 'Create New Event', desc: 'List your next event', href: '/organizer-dashboard/events/new', color: 'bg-primary' },
          { icon: QrCode, label: 'QR Check-in', desc: 'Scan tickets at venue', href: '/organizer-dashboard/check-in', color: 'bg-secondary' },
          { icon: IndianRupee, label: 'Request Payout', desc: 'Withdraw your earnings', href: '/organizer-dashboard/payouts', color: 'bg-green-500' },
        ].map((item) => (
          <Link key={item.label} to={item.href}
            className="bg-white rounded-2xl shadow-card p-5 hover:shadow-card-hover transition-all flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl ${item.color} flex items-center justify-center flex-shrink-0`}>
              <item.icon size={20} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-sm">{item.label}</p>
              <p className="text-text-hint text-xs">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}