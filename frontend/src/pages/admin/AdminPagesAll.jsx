import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Star, Zap, ZapOff, Trash2, Loader2, TrendingUp, Users, Calendar, IndianRupee } from 'lucide-react';
import { adminAPI } from '../../api';
import { formatDate, formatCurrency, getErrorMessage } from '../../utils';
import { Badge, Skeleton, EmptyState } from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

// ─── ADMIN DASHBOARD ─────────────────────────────────────────────────────────
export function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: async () => { const { data } = await adminAPI.getDashboard(); return data.data; },
  });

  const stats = data?.stats;

  const statCards = [
    { label: 'Total Users', value: (stats?.totalUsers || 0).toLocaleString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Events', value: (stats?.totalEvents || 0).toLocaleString(), icon: Calendar, color: 'text-primary', bg: 'bg-primary-50' },
    { label: 'Platform Revenue', value: formatCurrency(stats?.platformRevenue || 0), icon: IndianRupee, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Pending Reviews', value: (stats?.pendingApprovals || 0) + (stats?.pendingEvents || 0), icon: TrendingUp, color: 'text-secondary', bg: 'bg-orange-50' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-2xl">Platform Overview</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="bg-white rounded-2xl shadow-card p-5">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon size={20} className={s.color} />
            </div>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-text-muted text-xs mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {stats?.pendingApprovals > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="font-bold text-amber-800 mb-1">⚡ {stats.pendingApprovals} Organizer Application{stats.pendingApprovals > 1 ? 's' : ''} Pending</p>
            <p className="text-amber-700 text-sm">Review and approve organizer applications.</p>
            <a href="/admin/organizer-applications" className="inline-flex items-center gap-1 mt-3 text-amber-800 font-semibold text-sm hover:underline">Review Now →</a>
          </div>
        )}
        {stats?.pendingEvents > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
            <p className="font-bold text-blue-800 mb-1">📅 {stats.pendingEvents} Event{stats.pendingEvents > 1 ? 's' : ''} Awaiting Approval</p>
            <p className="text-blue-700 text-sm">Review event submissions to publish them.</p>
            <a href="/admin/events?status=pending_approval" className="inline-flex items-center gap-1 mt-3 text-blue-800 font-semibold text-sm hover:underline">Review Events →</a>
          </div>
        )}
      </div>

      {data?.categoryStats?.length > 0 && (
        <div className="bg-white rounded-2xl shadow-card p-5">
          <h3 className="font-bold mb-4">Events by Category</h3>
          <div className="space-y-2">
            {data.categoryStats.slice(0, 8).map((c) => {
              const total = data.categoryStats.reduce((s, x) => s + x.count, 0);
              return (
                <div key={c._id} className="flex items-center gap-3">
                  <p className="text-sm capitalize w-24 flex-shrink-0 text-text-muted">{c._id}</p>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${(c.count / total) * 100}%` }} />
                  </div>
                  <span className="text-xs font-bold text-primary w-8 text-right">{c.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN USERS ──────────────────────────────────────────────────────────────
export function AdminUsers() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['adminUsers', search, role],
    queryFn: async () => { const { data } = await adminAPI.getUsers({ search, role, limit: 30 }); return data; },
    keepPreviousData: true,
  });

  const banMutation = useMutation({
    mutationFn: ({ id, reason }) => adminAPI.banUser(id, reason),
    onSuccess: () => { queryClient.invalidateQueries(['adminUsers']); toast.success('User banned'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const unbanMutation = useMutation({
    mutationFn: (id) => adminAPI.unbanUser(id),
    onSuccess: () => { queryClient.invalidateQueries(['adminUsers']); toast.success('User unbanned'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const users = data?.data?.users || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">User Management</h1>
      <div className="flex gap-3 mb-5">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email..." className="input-field flex-1 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field w-36 text-sm">
          <option value="">All Roles</option>
          <option value="attendee">Attendee</option>
          <option value="organizer">Organizer</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface border-b border-[var(--border)]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-hint uppercase">User</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-hint uppercase">Role</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-hint uppercase">Joined</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-text-hint uppercase">Status</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-text-hint uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {isLoading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i}><td colSpan="5" className="px-4 py-3"><Skeleton className="h-6 w-full" /></td></tr>
              ))
            ) : users.map((u) => (
              <tr key={u._id} className="hover:bg-surface transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-text-primary">{u.name}</p>
                    <p className="text-text-hint text-xs">{u.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === 'admin' ? 'error' : u.role === 'organizer' ? 'purple' : 'muted'} className="capitalize">{u.role}</Badge>
                </td>
                <td className="px-4 py-3 text-text-muted text-xs">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  {u.isBanned ? <Badge variant="error">Banned</Badge> : u.isEmailVerified ? <Badge variant="success">Active</Badge> : <Badge variant="warning">Unverified</Badge>}
                </td>
                <td className="px-4 py-3 text-right">
                  {u.role !== 'admin' && (
                    u.isBanned ? (
                      <button onClick={() => unbanMutation.mutate(u._id)} className="text-xs text-green-600 font-medium hover:underline">Unban</button>
                    ) : (
                      <button onClick={() => { const r = window.prompt('Reason for ban:'); if (r) banMutation.mutate({ id: u._id, reason: r }); }}
                        className="text-xs text-red-500 font-medium hover:underline">Ban</button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── ORGANIZER APPLICATIONS ───────────────────────────────────────────────────
export function AdminApplications() {
  const [tab, setTab] = useState('pending');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['adminApplications', tab],
    queryFn: async () => { const { data } = await adminAPI.getApplications({ status: tab }); return data; },
  });

  const approveMutation = useMutation({
    mutationFn: (id) => adminAPI.approveOrganizer(id),
    onSuccess: () => { queryClient.invalidateQueries(['adminApplications']); toast.success('Organizer approved!'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => adminAPI.rejectOrganizer(id, reason),
    onSuccess: () => { queryClient.invalidateQueries(['adminApplications']); toast.success('Application rejected.'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const applications = data?.data?.applications || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Organizer Applications</h1>
      <div className="flex gap-2 mb-5">
        {['pending', 'approved', 'rejected'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${tab === t ? 'bg-primary text-white' : 'bg-white text-text-muted border border-[var(--border)]'}`}>
            {t}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
      ) : applications.length === 0 ? (
        <EmptyState title={`No ${tab} applications`} />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app._id} className="bg-white rounded-2xl shadow-card p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center text-primary font-bold flex-shrink-0">
                  {app.organizationName?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{app.organizationName}</p>
                      <p className="text-text-muted text-sm">{app.userId?.name} · {app.userId?.email}</p>
                    </div>
                    <Badge variant={tab === 'pending' ? 'warning' : tab === 'approved' ? 'success' : 'error'} className="capitalize flex-shrink-0">{tab}</Badge>
                  </div>
                  {app.description && <p className="text-text-muted text-sm mt-2 line-clamp-2">{app.description}</p>}
                  {app.website && <a href={app.website} target="_blank" rel="noopener" className="text-xs text-primary hover:underline mt-1 block">{app.website}</a>}
                  <p className="text-text-hint text-xs mt-2">Applied: {formatDate(app.applicationSubmittedAt)}</p>
                </div>
              </div>
              {tab === 'pending' && (
                <div className="flex gap-3 mt-4 pt-4 border-t border-[var(--border)]">
                  <button
                    onClick={() => approveMutation.mutate(app._id)}
                    disabled={approveMutation.isPending}
                    className="flex items-center gap-1.5 px-4 py-2 bg-green-50 text-green-700 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <CheckCircle size={15} /> Approve
                  </button>
                  <button
                    onClick={() => { const r = window.prompt('Rejection reason:'); if (r) rejectMutation.mutate({ id: app._id, reason: r }); }}
                    disabled={rejectMutation.isPending}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <XCircle size={15} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ADMIN EVENTS ─────────────────────────────────────────────────────────────
export function AdminEvents() {
  const [status, setStatus] = useState('pending_approval');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['adminEvents', status],
    queryFn: async () => { const { data } = await adminAPI.getEvents({ status, limit: 30 }); return data; },
  });

  const approveMutation = useMutation({
    mutationFn: (id) => adminAPI.approveEvent(id),
    onSuccess: () => { queryClient.invalidateQueries(['adminEvents']); toast.success('Event approved and published!'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => adminAPI.rejectEvent(id, reason),
    onSuccess: () => { queryClient.invalidateQueries(['adminEvents']); toast.success('Event rejected.'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const featureMutation = useMutation({
    mutationFn: ({ id, isFeatured }) => adminAPI.featureEvent(id, { isFeatured }),
    onSuccess: () => { queryClient.invalidateQueries(['adminEvents']); toast.success('Event featured status updated!'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const events = data?.data?.events || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Event Management</h1>
      <div className="flex gap-2 mb-5 flex-wrap">
        {[{ v: 'pending_approval', l: 'Pending' }, { v: 'approved', l: 'Live' }, { v: 'rejected', l: 'Rejected' }, { v: 'completed', l: 'Completed' }, { v: '', l: 'All' }].map((t) => (
          <button key={t.v} onClick={() => setStatus(t.v)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium flex-shrink-0 transition-all ${status === t.v ? 'bg-primary text-white' : 'bg-white text-text-muted border border-[var(--border)]'}`}>
            {t.l}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : events.length === 0 ? (
        <EmptyState type="events" title={`No ${status || 'events'} found`} />
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <div key={event._id} className="bg-white rounded-2xl shadow-card p-4">
              <div className="flex items-start gap-3">
                <div className="w-16 h-12 rounded-lg overflow-hidden flex-shrink-0">
                  <img src={event.coverImage?.url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=128'} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{event.title}</p>
                  <p className="text-xs text-text-muted">{event.organizer?.name} · {event.venue?.city} · {formatDate(event.startDate)}</p>
                  {event.rejectionReason && <p className="text-xs text-red-500 mt-1">Rejected: {event.rejectionReason}</p>}
                </div>
                <Badge variant={{ approved: 'success', pending_approval: 'warning', rejected: 'error', completed: 'muted', draft: 'muted' }[event.status] || 'muted'} className="flex-shrink-0 capitalize text-xs">
                  {event.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border)] flex-wrap">
                {event.status === 'pending_approval' && (
                  <>
                    <button onClick={() => approveMutation.mutate(event._id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 text-xs font-semibold rounded-lg hover:bg-green-100">
                      <CheckCircle size={13} /> Approve
                    </button>
                    <button onClick={() => { const r = window.prompt('Rejection reason:'); if (r) rejectMutation.mutate({ id: event._id, reason: r }); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-100">
                      <XCircle size={13} /> Reject
                    </button>
                  </>
                )}
                {event.status === 'approved' && (
                  <button onClick={() => featureMutation.mutate({ id: event._id, isFeatured: !event.isFeatured })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${event.isFeatured ? 'bg-secondary/10 text-secondary hover:bg-secondary/20' : 'bg-primary-50 text-primary hover:bg-primary-100'}`}>
                    {event.isFeatured ? <ZapOff size={13} /> : <Zap size={13} />}
                    {event.isFeatured ? 'Unfeature' : 'Feature'}
                  </button>
                )}
                <a href={`/events/${event.slug}`} target="_blank" className="text-xs text-primary hover:underline ml-auto">View →</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ADMIN PAYOUTS ────────────────────────────────────────────────────────────
export function AdminPayouts() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['adminPayouts'],
    queryFn: async () => { const { data } = await adminAPI.getPayouts({ status: 'pending', limit: 30 }); return data; },
  });

  const processMutation = useMutation({
    mutationFn: ({ id, transactionId }) => adminAPI.processPayout(id, { transactionId }),
    onSuccess: () => { queryClient.invalidateQueries(['adminPayouts']); toast.success('Payout marked as processed!'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const payouts = data?.data?.payouts || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Payout Requests</h1>
      {isLoading ? (
        <div className="space-y-3">{Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      ) : payouts.length === 0 ? (
        <EmptyState title="No pending payouts" description="All payout requests have been processed." />
      ) : (
        <div className="space-y-4">
          {payouts.map((payout) => (
            <div key={payout._id} className="bg-white rounded-2xl shadow-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-bold">{payout.organizer?.name}</p>
                  <p className="text-text-muted text-sm">{payout.organizer?.email}</p>
                  <p className="text-text-hint text-xs mt-1">Requested: {formatDate(payout.requestedAt)}</p>
                  {payout.events?.length > 0 && <p className="text-xs text-text-muted mt-1">For: {payout.events.map((e) => e.title).join(', ')}</p>}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-text-hint">Payable Amount</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(payout.payableAmount)}</p>
                  <p className="text-xs text-text-hint">of {formatCurrency(payout.totalAmount)} total</p>
                </div>
              </div>
              {payout.paymentDetails && (
                <div className="mt-3 pt-3 border-t border-[var(--border)] text-xs text-text-muted">
                  {payout.paymentDetails.upiId && <p>UPI: {payout.paymentDetails.upiId}</p>}
                  {payout.paymentDetails.accountNumber && <p>Account: {payout.paymentDetails.accountNumber}</p>}
                </div>
              )}
              <div className="mt-4 pt-3 border-t border-[var(--border)]">
                <button
                  onClick={() => { const txn = window.prompt('Enter Transaction ID:'); if (txn) processMutation.mutate({ id: payout._id, transactionId: txn }); }}
                  disabled={processMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 text-sm font-semibold rounded-lg hover:bg-green-100 transition-colors"
                >
                  {processMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                  Mark as Processed
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ADMIN REVIEWS ────────────────────────────────────────────────────────────
export function AdminReviews() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['adminReviews'],
    queryFn: async () => { const { data } = await adminAPI.getReviews({ limit: 30 }); return data; },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminAPI.deleteReview(id),
    onSuccess: () => { queryClient.invalidateQueries(['adminReviews']); toast.success('Review deleted.'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reviews = data?.data?.reviews || [];

  return (
    <div>
      <h1 className="font-bold text-2xl mb-6">Content Moderation</h1>
      {isLoading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : reviews.length === 0 ? (
        <EmptyState title="No reviews" />
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div key={review._id} className="bg-white rounded-2xl shadow-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm">{review.user?.name}</span>
                    <div className="flex gap-0.5">
                      {Array(review.rating).fill(0).map((_, i) => (
                        <Star key={i} size={11} className="text-amber-400 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-text-muted mb-1">on <span className="font-medium">{review.event?.title}</span></p>
                  <p className="text-sm text-text-muted line-clamp-2">{review.body}</p>
                </div>
                <button
                  onClick={() => { if (window.confirm('Delete this review?')) deleteMutation.mutate(review._id); }}
                  className="text-red-400 hover:text-red-600 flex-shrink-0 p-1"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
