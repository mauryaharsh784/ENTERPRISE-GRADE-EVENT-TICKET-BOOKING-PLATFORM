import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Filter, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, wishlistApi } from '../../api/services';
import { EventCard } from '../../components/events/EventCard';
import { Button, Card, EmptyState, Pagination, Skeleton } from '../../components/ui/Primitives';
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
        <Button variant="outline" size="sm" onClick={resetFilters}>
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="p-5 space-y-4 bg-[#F8FAFC]/60">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search title, code, keyword..."
              aria-label="Search keyword"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>

          <select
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

          <input
            type="text"
            placeholder="City or Venue..."
            aria-label="Filter by venue or city"
            value={filters.venue}
            onChange={(e) => updateFilter('venue', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
          />

          <select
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <input
            type="number"
            min="0"
            placeholder="Min Price (INR)"
            aria-label="Minimum price"
            value={filters.minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max Price (INR)"
            aria-label="Maximum price"
            value={filters.maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none"
          />
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none"
          />
          <input
            type="date"
            aria-label="End date"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none"
          />
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-80 w-full" />
          ))}
        </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
