import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Compass,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, wishlistApi } from '../../api/services';
import {
  AdaptiveEventCollection,
  EventCard,
  getResponsiveEventGridClass
} from '../../components/events/EventCard';
import {
  Button,
  Card,
  EmptyState,
  EventCardSkeletonGrid,
  Pagination
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { getCategoryVisual } from '../../utils/categoryIcons';
import { formatDateOnly } from '../../utils/formatters';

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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const filters = {
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('city') || '',
    venue: searchParams.get('venue') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    pricing: searchParams.get('pricing') || '',
    weekend: searchParams.get('weekend') || '',
    sort: searchParams.get('sort') || 'date_asc',
    page: Number(searchParams.get('page') || 1)
  };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, String(value));
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: eventsRes, isLoading, isError } = useQuery({
    queryKey: ['events', 'search', filters],
    queryFn: () =>
      eventsApi.search({
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.city ? { city: filters.city } : {}),
        ...(filters.venue ? { venue: filters.venue } : {}),
        ...(filters.minPrice !== '' ? { minPrice: filters.minPrice } : {}),
        ...(filters.maxPrice !== '' ? { maxPrice: filters.maxPrice } : {}),
        ...(filters.startDate ? { startDate: filters.startDate } : {}),
        ...(filters.endDate ? { endDate: filters.endDate } : {}),
        ...(filters.pricing ? { pricing: filters.pricing } : {}),
        ...(filters.weekend ? { weekend: filters.weekend } : {}),
        sort: filters.sort,
        page: filters.page,
        limit: 12
      })
  });

  const { data: featuredExtraRes } = useQuery({
    queryKey: ['events', 'explore-recommended'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const { data: wishlistRes } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list(),
    enabled: Boolean(isAuthenticated)
  });

  const wishlistMutation = useMutation({
    mutationFn: (id) => wishlistApi.toggle(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: () => toast.error('Sign in to bookmark events')
  });

  const categories = useMemo(() => catData?.data || [], [catData?.data]);
  const categoryNameMap = useMemo(
    () => new Map(categories.map((cat) => [cat._id, cat.name])),
    [categories]
  );
  const events = eventsRes?.data || [];
  const meta = eventsRes?.meta;
  const recommended = featuredExtraRes?.data || [];
  const wishlistedIds = new Set((wishlistRes?.data || []).map((w) => w.event?._id).filter(Boolean));

  const advancedFilterCount = [
    filters.venue,
    filters.minPrice,
    filters.maxPrice,
    filters.startDate,
    filters.endDate,
    filters.sort !== 'date_asc' ? filters.sort : ''
  ].filter(Boolean).length;

  const activeChips = [];
  if (filters.q) activeChips.push({ key: 'q', label: `Keyword: ${filters.q}` });
  if (filters.category) {
    activeChips.push({
      key: 'category',
      label: `Category: ${categoryNameMap.get(filters.category) || 'Selected'}`
    });
  }
  if (filters.city) activeChips.push({ key: 'city', label: `City: ${filters.city}` });
  if (filters.venue) activeChips.push({ key: 'venue', label: `Venue: ${filters.venue}` });
  if (filters.pricing) {
    activeChips.push({
      key: 'pricing',
      label: filters.pricing === 'free' ? 'Free Events' : 'Paid Tickets'
    });
  }
  if (filters.weekend === 'true') {
    activeChips.push({ key: 'weekend', label: 'This Weekend' });
  }
  if (filters.minPrice !== '') {
    activeChips.push({ key: 'minPrice', label: `Min ₹${filters.minPrice}` });
  }
  if (filters.maxPrice !== '') {
    activeChips.push({ key: 'maxPrice', label: `Max ₹${filters.maxPrice}` });
  }
  if (filters.startDate) {
    activeChips.push({ key: 'startDate', label: `From ${formatDateOnly(filters.startDate)}` });
  }
  if (filters.endDate) {
    activeChips.push({ key: 'endDate', label: `To ${formatDateOnly(filters.endDate)}` });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Compact Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" /> Live Directory
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {filters.city ? `Explore Events in ${filters.city}` : 'Explore Upcoming Events'}
          </h1>
          <p className="text-sm text-[#64748B]">
            Concerts, workshops, comedy nights, and developer summits—filtered live from verified inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isLoading && !isError && (
            <span
              data-testid="events-result-count"
              className="text-xs font-medium text-[#64748B] bg-[#F8FAFC] px-3 py-1.5 rounded-full border border-[#E5E7EB]"
            >
              Showing <strong className="text-[#111827]">{events.length}</strong> of{' '}
              <strong className="text-[#111827]">{meta?.total ?? events.length}</strong> upcoming events
            </span>
          )}
          {activeChips.length > 0 && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </Button>
          )}
        </div>
      </div>

      {/* Streamlined Search + City + Quick Toggles + Drawer Trigger */}
      <div className="space-y-3">
        <div className="bg-white p-2.5 rounded-2xl border border-[#E5E7EB] shadow-soft flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
            <input
              id="filter-q"
              type="text"
              placeholder="Search title, artist, or topic..."
              aria-label="Search keyword"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
              className="w-full pl-10 pr-3 py-2 text-sm bg-[#F8FAFC]/70 border border-transparent focus:border-[#E5E7EB] focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
            <div className="relative w-full sm:w-44 shrink-0">
              <MapPin className="w-4 h-4 text-[#6D4AFF] absolute left-3 top-2.5 pointer-events-none" />
              <select
                id="filter-city"
                aria-label="Filter by city"
                value={filters.city}
                onChange={(e) => updateFilter('city', e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC]/70 border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              >
                <option value="">All Cities</option>
                {TOP_CITIES.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateFilter('pricing', filters.pricing === 'free' ? '' : 'free')}
                aria-pressed={filters.pricing === 'free'}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filters.pricing === 'free'
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                Free Events
              </button>

              <button
                type="button"
                onClick={() => updateFilter('weekend', filters.weekend === 'true' ? '' : 'true')}
                aria-pressed={filters.weekend === 'true'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filters.weekend === 'true'
                    ? 'bg-[#F3F1FF] text-[#6D4AFF] border-[#6D4AFF]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                This Weekend
              </button>

              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filtersOpen || advancedFilterCount > 0
                    ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                    : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#6D4AFF]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Single-Line Category Chips */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => updateFilter('category', '')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors shrink-0 ${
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
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors shrink-0 ${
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

        {/* Collapsible Advanced Filter Drawer (stays mounted hidden when closed for accessibility & test parity) */}
        <Card className={`${filtersOpen ? 'block' : 'hidden'} p-5 bg-[#F8FAFC]`}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111827]">
              Price, Date &amp; Sort Controls
            </p>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="text-xs font-medium text-[#64748B] hover:text-[#111827] inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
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
              <label htmlFor="filter-pricing" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                Pricing
              </label>
              <select
                id="filter-pricing"
                aria-label="Filter by price tier"
                value={filters.pricing}
                onChange={(e) => updateFilter('pricing', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              >
                <option value="">All Prices</option>
                <option value="free">Free Events</option>
                <option value="paid">Paid Tickets</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                Min Price (INR)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                placeholder="0"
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
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>

            <div>
              <label htmlFor="filter-from-date" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                From Date
              </label>
              <input
                id="filter-from-date"
                type="date"
                aria-label="From date"
                value={filters.startDate}
                onChange={(e) => updateFilter('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>

            <div>
              <label htmlFor="filter-to-date" className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                To Date
              </label>
              <input
                id="filter-to-date"
                type="date"
                aria-label="To date"
                value={filters.endDate}
                onChange={(e) => updateFilter('endDate', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="filter-sort" className="text-xs font-semibold text-[#64748B]">
                Sort by:
              </label>
              <select
                id="filter-sort"
                aria-label="Sort events"
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              >
                <option value="date_asc">Soonest First</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>

            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset All Filters
            </Button>
          </div>
        </Card>
      </div>

      {/* Removable Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateFilter(chip.key, '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3F1FF] border border-[#6D4AFF]/25 text-xs font-medium text-[#6D4AFF] hover:bg-[#EAE5FF] transition-colors"
            >
              <span>{chip.label}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      )}

      {/* Results Area — Visible in First Viewport */}
      {isLoading ? (
        <EventCardSkeletonGrid count={6} />
      ) : isError ? (
        <EmptyState
          icon={Search}
          title="Unable to load events"
          description="We could not reach the events service. Please retry."
          action={<Button onClick={() => window.location.reload()}>Retry</Button>}
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No upcoming events match these filters"
          description="Try broadening your dates, clearing price caps, or switching to All Cities."
          action={<Button onClick={resetFilters}>Reset All Filters</Button>}
        />
      ) : (
        <div className="space-y-8">
          <div className={getResponsiveEventGridClass(events.length)}>
            {events.map((ev, idx) => (
              <EventCard
                key={ev._id}
                event={ev}
                eagerImage={idx < 3}
                wishlisted={wishlistedIds.has(ev._id)}
                onToggleWishlist={(id) => wishlistMutation.mutate(id)}
              />
            ))}
          </div>

          <Pagination meta={meta} onPageChange={(p) => updateFilter('page', p)} />
        </div>
      )}

      {/* Recommended Below Listing */}
      {recommended.length > 0 && (
        <section className="pt-8 border-t border-[#E5E7EB] space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Curated Picks</p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] mt-0.5">
                Featured Highlights
              </h2>
            </div>
            <Link to="/featured" className="text-sm font-medium text-[#6D4AFF] hover:underline">
              View featured →
            </Link>
          </div>
          <AdaptiveEventCollection
            events={recommended}
            wishlistedIds={wishlistedIds}
            onToggleWishlist={(id) => wishlistMutation.mutate(id)}
          />
        </section>
      )}
    </div>
  );
}
