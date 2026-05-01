import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import EventCard from '../components/events/EventCard';
import { EventCardSkeleton, EmptyState } from '../components/common/PageLoader';
import { eventAPI } from '../api';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['search', q],
    queryFn: async () => { const { data } = await eventAPI.search({ q }); return data; },
    enabled: !!q,
  });

  const events = data?.data?.events || [];

  return (
    <div className="min-h-screen pt-24 bg-surface">
      <div className="container-app py-8">
        <div className="flex items-center gap-3 mb-6">
          <Search size={20} className="text-primary" />
          <h1 className="font-bold text-2xl">Results for "{q}"</h1>
          {!isLoading && <span className="text-text-muted text-sm">({data?.pagination?.totalItems || 0} found)</span>}
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => <EventCardSkeleton key={i} />)}
          </div>
        ) : events.length === 0 ? (
          <EmptyState type="search" title={`No results for "${q}"`} description="Try a different search term or browse by category." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((event) => <EventCard key={event._id} event={event} />)}
          </div>
        )}
      </div>
    </div>
  );
}
