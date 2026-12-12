import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  Compass,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { getCategoryVisual } from '../../utils/categoryIcons';

const TOP_CITIES = [
  'Bengaluru',
  'Mumbai',
  'New Delhi',
  'Hyderabad',
  'Pune',
  'Gurugram',
  'Noida',
  'Chennai',
  'Jaipur',
  'Lucknow'
];

export function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    venue: searchParams.get('venue') || '',
    pricing: searchParams.get('pricing') || '',
    weekend: searchParams.get('weekend') || '',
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
      city: searchParams.get('city') || '',
      pricing: searchParams.get('pricing') || '',
      weekend: searchParams.get('weekend') || '',
      sort: searchParams.get('sort') || prev.sort || 'date_asc',
      page: Number(searchParams.get('page') || 1)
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

  const { data: recommendedRes } = useQuery({
    queryKey: ['events', 'featured', 'explore-recs'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const { data: wishlistRes } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list(),
    enabled: Boolean(isAuthenticated)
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
  const recommended = recommendedRes?.data || [];

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'pricing' && value ? { minPrice: '', maxPrice: '' } : {}),
      page: 1
    }));
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      category: '',
      city: '',
      venue: '',
      pricing: '',
      weekend: '',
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
    filters.pricing && {
      key: 'pricing',
      label: filters.pricing === 'free' ? 'Free Events' : 'Paid Events'
    },
    filters.weekend === 'true' && { key: 'weekend', label: 'This Weekend' },
    filters.minPrice && { key: 'minPrice', label: `Min: ₹${filters.minPrice}` },
    filters.maxPrice && { key: 'maxPrice', label: `Max: ₹${filters.maxPrice}` },
    filters.startDate && { key: 'startDate', label: `From: ${filters.startDate}` },
    filters.endDate && { key: 'endDate', label: `To: ${filters.endDate}` }
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#F8FAFC] via-white to-[#6D4AFF]/[0.04] border border-[#E5E7EB] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" /> Event Directory
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">Explore Upcoming Events</h1>
          <p className="text-sm text-[#64748B]">
            Discover live concerts, summits, hands-on workshops, comedy nights, and free community gatherings across India.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isLoading && !isError && (
            <span data-testid="events-result-count" className="text-xs font-medium text-[#64748B] bg-white px-3 py-1.5 rounded-full border border-[#E5E7EB]">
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

      {/* Category Filter Chips + Quick Pricing / Weekend Pills */}
      <div className="space-y-3">
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter('category', '')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                !filters.category
                  ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                  : 'bg-white text-[#64748B] border-[#E5E7EB] hover:border-[#6D4AFF]/40 hover:text-[#111827]'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => {
              const { Icon } = getCategoryVisual(cat);
              const active = filters.category === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => updateFilter('category', active ? '' : cat._id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                      : 'bg-white text-[#64748B] border-[#E5E7EB] hover:border-[#6D4AFF]/40 hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: 'All Prices' },
            { value: 'free', label: 'Free Events' },
            { value: 'paid', label: 'Paid Tickets' }
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateFilter('pricing', opt.value)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                filters.pricing === opt.value
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-[#F8FAFC] text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => updateFilter('weekend', filters.weekend === 'true' ? '' : 'true')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              filters.weekend === 'true'
                ? 'bg-[#6D4AFF]/15 text-[#6D4AFF] border-[#6D4AFF]'
                : 'bg-[#F8FAFC] text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            This Weekend
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-5 space-y-4 bg-[#F8FAFC]/60">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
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
            <label htmlFor="filter-city" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              City
            </label>
            <select
              id="filter-city"
              aria-label="Filter by city"
              value={filters.city}
              onChange={(e) => updateFilter('city', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option value="">All Cities</option>
              {TOP_CITIES.map((cityName) => (
                <option key={cityName} value={cityName}>
                  {cityName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              placeholder="Venue or neighborhood..."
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
        <div className="space-y-6">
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
        </div>
      )}

      {/* Recommended Events Below Listing */}
      {recommended.length > 0 && (
        <section className="pt-8 border-t border-[#E5E7EB] space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Recommended Picks
              </p>
              <h2 className="text-2xl font-bold text-[#111827] mt-1">Featured Highlights</h2>
            </div>
            <Link to="/featured" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
              View featured <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className={getResponsiveEventGridClass(recommended.length)}>
            {recommended.map((ev) => (
              <EventCard
                key={ev._id}
                event={ev}
                wishlisted={wishlistedIds.has(ev._id)}
                onToggleWishlist={(id) => wishlistMutation.mutate(id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Destinations & Categories */}
      <section className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base text-[#111827] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#6D4AFF]" /> Popular Destinations
          </h3>
          <div className="flex flex-wrap gap-2">
            {TOP_CITIES.map((cityName) => (
              <button
                key={cityName}
                type="button"
                onClick={() => updateFilter('city', cityName)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#F8FAFC] hover:bg-[#6D4AFF]/10 text-[#111827] hover:text-[#6D4AFF] border border-[#E5E7EB] transition-colors"
              >
                {cityName}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base text-[#111827]">Browse By Category</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateFilter('category', cat._id)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#F8FAFC] hover:bg-[#6D4AFF]/10 text-[#111827] hover:text-[#6D4AFF] border border-[#E5E7EB] transition-colors"
              >
                {cat.name} ({cat.eventCount ?? 0})
              </button>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
