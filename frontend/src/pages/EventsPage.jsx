import { useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { List, Map, SlidersHorizontal, X, Search, ChevronDown } from 'lucide-react';
import EventCard from '../components/events/EventCard';
import { EventCardSkeleton, EmptyState } from '../components/common/PageLoader';
import { eventAPI } from '../api';
import { CATEGORIES } from '../constants';
import { useIntersectionObserver, useDebounce } from '../hooks';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'date', label: 'Upcoming First' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'newest', label: 'Newly Added' },
];

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');

  const city = searchParams.get('city') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'relevance';
  const freeOnly = searchParams.get('freeOnly') === 'true';
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  const debouncedSearch = useDebounce(searchInput, 500);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isFetching } = useInfiniteQuery({
    queryKey: ['events', 'discover', { city, category, sort, freeOnly, lat, lng, q: debouncedSearch }],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await eventAPI.discover({
        city, category, sort, freeOnly: freeOnly || undefined,
        lat, lng, radius: 50, page: pageParam, limit: 12,
        search: debouncedSearch || undefined,
      });
      return data;
    },
    getNextPageParam: (last) => last.pagination.hasNextPage ? last.pagination.currentPage + 1 : undefined,
    staleTime: 2 * 60 * 1000,
  });

  const loadMoreRef = useIntersectionObserver(useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]));

  const allEvents = data?.pages.flatMap((p) => p.data.events) || [];
  const totalItems = data?.pages[0]?.pagination.totalItems || 0;

  return (
    <div className="min-h-screen pt-20 bg-surface">
      {/* ─── Header ─────────────────────────────────────── */}
      <div className="bg-white border-b border-[var(--border)] sticky top-16 z-30">
        <div className="container-app py-3">
          {/* Search bar */}
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-hint" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search events, venues, organizers..."
                className="input-field pl-9 py-2 text-sm"
              />
              {searchInput && (
                <button onClick={() => setSearchInput('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-hint hover:text-text-primary">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="relative hidden md:block">
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="input-field py-2 pr-8 text-sm appearance-none cursor-pointer min-w-[140px]"
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            </div>

            {/* Filters toggle */}
            <button
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${filtersOpen || category || freeOnly ? 'bg-primary text-white border-primary' : 'border-[var(--border)] text-text-muted hover:border-primary hover:text-primary'}`}
            >
              <SlidersHorizontal size={15} />
              Filters
              {(category || freeOnly) && <span className="ml-1 w-4 h-4 bg-white/30 rounded-full text-xs flex items-center justify-center">{[category, freeOnly].filter(Boolean).length}</span>}
            </button>

            {/* View Toggle */}
            <div className="hidden md:flex items-center gap-1 border border-[var(--border)] rounded-lg p-1">
              <button onClick={() => setViewMode('list')} className={`p-1.5 rounded transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:text-primary'}`}>
                <List size={16} />
              </button>
              <button onClick={() => setViewMode('map')} className={`p-1.5 rounded transition-colors ${viewMode === 'map' ? 'bg-primary text-white' : 'text-text-muted hover:text-primary'}`}>
                <Map size={16} />
              </button>
            </div>
          </div>

          {/* Categories horizontal scroll */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button
              onClick={() => updateParam('category', '')}
              className={`category-pill flex-shrink-0 ${!category ? 'active' : ''}`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => updateParam('category', category === cat.id ? '' : cat.id)}
                className={`category-pill flex-shrink-0 ${category === cat.id ? 'active' : ''}`}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filter panel */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-[var(--border)] overflow-hidden"
            >
              <div className="container-app py-4 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeOnly}
                    onChange={(e) => updateParam('freeOnly', e.target.checked ? 'true' : '')}
                    className="w-4 h-4 rounded accent-primary"
                  />
                  <span className="text-sm font-medium text-text-primary">Free events only</span>
                </label>

                {city && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 border border-primary/20 rounded-full text-sm text-primary font-medium">
                    📍 {city}
                    <button onClick={() => updateParam('city', '')} className="hover:text-primary-700">
                      <X size={12} />
                    </button>
                  </div>
                )}

                {(category || freeOnly || city) && (
                  <button
                    onClick={() => { setSearchParams(new URLSearchParams()); setSearchInput(''); }}
                    className="text-sm text-red-500 hover:underline font-medium"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Content ─────────────────────────────────────── */}
      <div className="container-app py-8">
        {/* Results count */}
        {!isLoading && (
          <div className="flex items-center justify-between mb-5">
            <p className="text-text-muted text-sm">
              {totalItems > 0 ? (
                <>{totalItems.toLocaleString()} event{totalItems !== 1 ? 's' : ''} found{city ? ` in ${city}` : ''}</>
              ) : 'No events found'}
            </p>
            <div className="md:hidden">
              <select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="text-sm text-text-muted border border-[var(--border)] rounded-lg px-2 py-1">
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Event Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array(6).fill(0).map((_, i) => <EventCardSkeleton key={i} />)}
          </div>
        ) : allEvents.length === 0 ? (
          <EmptyState
            type="events"
            title="No events found"
            description={`Try changing your filters or exploring a different city.`}
            action={
              <button onClick={() => setSearchParams(new URLSearchParams())} className="btn-primary">
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {allEvents.map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>

            {/* Load more trigger */}
            <div ref={loadMoreRef} className="py-8 flex justify-center">
              {isFetchingNextPage && (
                <div className="flex items-center gap-2 text-text-muted text-sm">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Loading more...
                </div>
              )}
              {!hasNextPage && allEvents.length > 0 && (
                <p className="text-text-hint text-sm">You've seen all events! 🎉</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
