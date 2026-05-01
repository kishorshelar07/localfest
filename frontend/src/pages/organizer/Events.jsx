import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Edit, BarChart3, Users, Send, XCircle, Eye, Ticket } from 'lucide-react';
import { organizerAPI } from '../../api';
import { formatDate, formatCurrency, getErrorMessage, getCloudinaryUrl } from '../../utils';
import { Skeleton, Badge, EmptyState } from '../../components/common/PageLoader';
import toast from 'react-hot-toast';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'approved', label: 'Live' },
  { id: 'draft', label: 'Drafts' },
  { id: 'pending_approval', label: 'Pending' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'completed', label: 'Completed' },
];

const statusBadge = {
  approved: 'success', draft: 'muted', pending_approval: 'warning',
  rejected: 'error', cancelled: 'error', completed: 'muted',
};

export default function OrganizerEvents() {
  const [activeTab, setActiveTab] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['myEvents', activeTab],
    queryFn: async () => {
      const { data } = await organizerAPI.getMyEvents({ status: activeTab || undefined, limit: 50 });
      return data;
    },
  });

  const submitMutation = useMutation({
    mutationFn: (id) => organizerAPI.submitEvent(id),
    onSuccess: () => { queryClient.invalidateQueries(['myEvents']); toast.success('Event submitted for review!'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => organizerAPI.cancelEvent(id),
    onSuccess: () => { queryClient.invalidateQueries(['myEvents']); toast.success('Event cancelled.'); },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const events = data?.data?.events || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-bold text-2xl">My Events</h1>
        <Link to="/organizer-dashboard/events/new" className="btn-primary text-sm">
          <Plus size={16} /> New Event
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-6">
        {STATUS_TABS.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap flex-shrink-0 transition-all ${activeTab === tab.id ? 'bg-primary text-white' : 'bg-white text-text-muted border border-[var(--border)] hover:border-primary hover:text-primary'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : events.length === 0 ? (
        <EmptyState type="events" title="No events found"
          description="Create your first event and start selling tickets."
          action={<Link to="/organizer-dashboard/events/new" className="btn-primary">Create Event</Link>} />
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <motion.div key={event._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="bg-white rounded-2xl shadow-card overflow-hidden">
              <div className="flex items-start gap-4 p-4">
                <div className="w-20 h-16 rounded-xl overflow-hidden flex-shrink-0">
                  <img
                    src={event.coverImage?.url ? getCloudinaryUrl(event.coverImage.url, { width: 160, height: 128 }) : 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=160'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap">
                    <h3 className="font-bold text-sm flex-1 min-w-0 truncate">{event.title}</h3>
                    <Badge variant={statusBadge[event.status] || 'muted'} className="capitalize flex-shrink-0">
                      {event.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted mt-1">{formatDate(event.startDate, 'EEE, dd MMM yyyy')} • {event.startTime}</p>
                  <p className="text-xs text-text-hint">{event.venue?.city}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="flex items-center gap-1 text-xs text-text-muted">
                      <Ticket size={12} className="text-primary" />
                      {event.totalTicketsSold}/{event.totalCapacity} sold
                    </span>
                    {event.totalTicketsSold > 0 && (
                      <span className="text-xs font-semibold text-green-600">
                        ≈{formatCurrency(event.totalTicketsSold * (event.ticketTypes?.[0]?.price || 0) * 0.95)}
                      </span>
                    )}
                    {event.rejectionReason && (
                      <span className="text-xs text-red-500 truncate">Rejected: {event.rejectionReason}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action bar */}
              <div className="flex items-center gap-2 px-4 pb-4 flex-wrap">
                {['draft', 'rejected'].includes(event.status) && (
                  <Link to={`/organizer-dashboard/events/${event._id}/edit`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-text-muted text-xs font-medium hover:text-primary hover:bg-primary-50 transition-colors">
                    <Edit size={13} /> Edit
                  </Link>
                )}
                {['draft', 'rejected'].includes(event.status) && (
                  <button onClick={() => submitMutation.mutate(event._id)} disabled={submitMutation.isPending}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-50 text-primary text-xs font-medium hover:bg-primary hover:text-white transition-colors">
                    <Send size={13} /> Submit for Review
                  </button>
                )}
                {event.status === 'approved' && (
                  <>
                    <Link to={`/organizer-dashboard/events/${event._id}/analytics`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-text-muted text-xs font-medium hover:text-primary hover:bg-primary-50 transition-colors">
                      <BarChart3 size={13} /> Analytics
                    </Link>
                    <Link to={`/organizer-dashboard/events/${event._id}/attendees`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-text-muted text-xs font-medium hover:text-primary hover:bg-primary-50 transition-colors">
                      <Users size={13} /> Attendees
                    </Link>
                    <Link to={`/events/${event.slug}`} target="_blank"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface text-text-muted text-xs font-medium hover:text-primary hover:bg-primary-50 transition-colors">
                      <Eye size={13} /> View Live
                    </Link>
                    <button onClick={() => { if (window.confirm('Cancel this event?')) cancelMutation.mutate(event._id); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-500 text-xs font-medium hover:bg-red-100 transition-colors ml-auto">
                      <XCircle size={13} /> Cancel
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
