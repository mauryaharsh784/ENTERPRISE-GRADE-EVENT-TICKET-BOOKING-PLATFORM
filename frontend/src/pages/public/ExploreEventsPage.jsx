import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Filter, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, wishlistApi } from '../../api/services';
import { EventCard, getResponsiveEventGridClass } from '../../components/events/EventCard';
import {
  Button,
  Card,
  EmptyState,
  EventCardSkeletonGrid,
  Pagination
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';

export function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    venue: searchParams.get('venue') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    sort: searchParams.get('sort') || 'date_asc',
    page: Number(searchParams.get('page') || 1)
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      city: searchParams.get('city') || ''
    }));
  }, [searchParams]);

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: eventsRes, isLoading, isError } = useQuery({
    queryKey: ['events', 'search', filters],
    queryFn: () => {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      return eventsApi.search(cleanParams);
    }
  });

  const { data: wishlistRes } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list(),
    enabled: isAuthenticated
  });

  const wishlistMutation = useMutation({
    mutationFn: (eventId) => wishlistApi.toggle(eventId),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: () => toast.error('Please log in to save events to your wishlist')
  });

  const wishlistedIds = new Set((wishlistRes?.data || []).map((w) => w.event?._id));
  const events = eventsRes?.data || [];
  const meta = eventsRes?.meta;
  const categories = categoriesRes?.data || [];

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      category: '',
      city: '',
      venue: '',
      minPrice: '',
      maxPrice: '',
      startDate: '',
      endDate: '',
      sort: 'date_asc',
      page: 1
    });
    setSearchParams({});
  };

  const selectedCategoryName = categories.find((c) => c._id === filters.category)?.name;
  const activeChips = [
    filters.q && { key: 'q', label: `Keyword: ${filters.q}` },
    filters.category && { key: 'category', label: `Category: ${selectedCategoryName || 'Selected'}` },
    filters.city && { key: 'city', label: `City: ${filters.city}` },
    filters.venue && { key: 'venue', label: `Venue: ${filters.venue}` },
    filters.minPrice && { key: 'minPrice', label: `Min: ₹${filters.minPrice}` },
    filters.maxPrice && { key: 'maxPrice', label: `Max: ₹${filters.maxPrice}` },
    filters.startDate && { key: 'startDate', label: `From: ${filters.startDate}` },
    filters.endDate && { key: 'endDate', label: `To: ${filters.endDate}` }
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Event Directory</p>
          <h1 className="text-3xl font-bold text-[#111827] mt-1">Explore Upcoming Events</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Filter by category, city, venue, dates, or ticket price range.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isLoading && !isError && (
            <span data-testid="events-result-count" className="text-xs font-medium text-[#64748B]">
              Showing <strong className="text-[#111827]">{events.length}</strong> of{' '}
              <strong className="text-[#111827]">{meta?.total ?? events.length}</strong> upcoming events
            </span>
          )}
          <Button variant="outline" size="sm" onClick={resetFilters}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-5 space-y-4 bg-[#F8FAFC]/60">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="filter-q" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Keyword
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
              <input
                id="filter-q"
                type="text"
                placeholder="Search title, code, keyword..."
                aria-label="Search keyword"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Category
            </label>
            <select
              id="filter-category"
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              City or Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="City or Venue..."
              aria-label="Filter by venue or city"
              value={filters.venue}
              onChange={(e) => updateFilter('venue', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Sort By
            </label>
            <select
              id="filter-sort"
              aria-label="Sort events"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option value="date_asc">Soonest First</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Recently Added</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="filter-min-price" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Min Price (INR)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              placeholder="0"
              aria-label="Minimum price"
              value={filters.minPrice}
              onChange={(e) => updateFilter('minPrice', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Max Price (INR)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              placeholder="Any"
              aria-label="Maximum price"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label htmlFor="filter-start-date" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              aria-label="Start date"
              value={filters.startDate}
              onChange={(e) => updateFilter('startDate', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label htmlFor="filter-end-date" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              aria-label="End date"
              value={filters.endDate}
              onChange={(e) => updateFilter('endDate', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E7EB]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Active:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => updateFilter(chip.key, '')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF] text-xs font-medium hover:bg-[#6D4AFF]/15 transition-colors"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Results */}
      {isLoading ? (
        <EventCardSkeletonGrid count={6} />
      ) : isError ? (
        <EmptyState
          icon={Filter}
          title="Unable to load events"
          description="Please check your connection and try refreshing."
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No matching events found"
          description="Try broadening your search keywords, date range, or price filters."
          action={<Button onClick={resetFilters}>Clear All Filters</Button>}
        />
      ) : (
        <>
          <div className={getResponsiveEventGridClass(events.length)}>
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                wishlisted={wishlistedIds.has(event._id)}
                onToggleWishlist={(id) => wishlistMutation.mutate(id)}
              />
            ))}
          </div>
          <Pagination
            meta={meta}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </>
      )}
    </div>
  );
}
