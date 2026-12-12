import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Mail,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Zap
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, newsletterApi, wishlistApi } from '../../api/services';
import {
  AdaptiveEventCollection,
  CuratedEmptyAlternative,
  EventCard
} from '../../components/events/EventCard';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import {
  Button,
  buttonClasses,
  Card,
  EventCardSkeletonGrid,
  SectionReveal
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { getCategoryVisual } from '../../utils/categoryIcons';
import { getApiErrorMessage } from '../../utils/formatters';

const POPULAR_CITIES = [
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

const CITY_PREF_KEY = 'eventify_preferred_city';

// Dedicated Hero mosaic images (distinct from category & individual event banners)
const HERO_IMAGES = {
  lead: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1000&q=80',
  topRight: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=800&q=80',
  bottomRight: 'https://images.unsplash.com/photo-1560439514-4e9645039924?auto=format&fit=crop&w=800&q=80'
};

const HOME_FAQS = [
  {
    q: 'How fast do I get my tickets after booking?',
    a: 'Free bookings confirm immediately, and paid bookings confirm right after checkout verification. Your scannable QR passes and PDF downloads appear at once in Digital Tickets.'
  },
  {
    q: 'Can I cancel a booking if my schedule changes?',
    a: 'Yes. You can cancel eligible bookings anytime before the event start time directly from My Bookings. Cancelled seats return to public availability automatically.'
  },
  {
    q: 'Are promo codes supported during checkout?',
    a: 'Yes. Organizers can publish percentage or fixed discount codes that you can preview and apply inside the Event Details booking summary before paying.'
  },
  {
    q: 'How do organizers validate tickets at the venue?',
    a: 'Every ticket carries a signed QR identifier. Organizers scan it once from Organizer Studio to admit guests and prevent duplicate entries.'
  }
];

function getSavedCity() {
  try {
    return localStorage.getItem(CITY_PREF_KEY) || '';
  } catch {
    return '';
  }
}

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState(getSavedCity);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const trendingRailRef = useRef(null);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    try {
      if (city) {
        localStorage.setItem(CITY_PREF_KEY, city);
      } else {
        localStorage.removeItem(CITY_PREF_KEY);
      }
    } catch {
      // ignore storage unavailability
    }
  }, [city]);

  const { data: featuredRes, isLoading: loadingFeatured } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const { data: trendingRes, isLoading: loadingTrending } = useQuery({
    queryKey: ['events', 'trending'],
    queryFn: () => eventsApi.trending({ limit: 6 })
  });

  const { data: upcomingRes, isLoading: loadingUpcoming } = useQuery({
    queryKey: ['events', 'home-upcoming', city],
    queryFn: () =>
      eventsApi.search({
        sort: 'date_asc',
        limit: 6,
        ...(city ? { city } : {})
      })
  });

  const { data: weekendRes, isLoading: loadingWeekend } = useQuery({
    queryKey: ['events', 'home-weekend'],
    queryFn: () => eventsApi.search({ weekend: 'true', limit: 4 })
  });

  const { data: freeRes, isLoading: loadingFree } = useQuery({
    queryKey: ['events', 'home-free'],
    queryFn: () => eventsApi.search({ pricing: 'free', limit: 4 })
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: statsRes } = useQuery({
    queryKey: ['events', 'stats'],
    queryFn: () => (eventsApi.stats ? eventsApi.stats() : Promise.resolve({ data: null }))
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
    onError: () => toast.error('Please sign in to save events to your wishlist')
  });

  const newsletterMutation = useMutation({
    mutationFn: (email) => newsletterApi.subscribe(email),
    onSuccess: (res) => {
      toast.success(res.message || 'Subscribed to Eventify updates!');
      setNewsletterEmail('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Enter a valid email address'))
  });

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (city) params.set('city', city);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    newsletterMutation.mutate(newsletterEmail.trim());
  };

  const scrollTrendingRail = (direction) => {
    const rail = trendingRailRef.current;
    if (!rail) return;
    const distance = Math.max(320, rail.clientWidth * 0.72);
    rail.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  const featured = useMemo(() => featuredRes?.data || [], [featuredRes?.data]);
  const trending = useMemo(() => trendingRes?.data || [], [trendingRes?.data]);
  const rawUpcoming = useMemo(() => upcomingRes?.data || [], [upcomingRes?.data]);
  const weekendEvents = useMemo(() => weekendRes?.data || [], [weekendRes?.data]);
  const freeEvents = useMemo(() => freeRes?.data || [], [freeRes?.data]);
  const categories = useMemo(() => categoriesRes?.data || [], [categoriesRes?.data]);
  const stats = statsRes?.data;
  const topCities = stats?.topCities || [];

  // Reduce cross-section repetition when enough distinct upcoming events exist
  const upcoming = useMemo(() => {
    const featuredIds = new Set(featured.map((f) => f._id));
    const distinct = rawUpcoming.filter((ev) => !featuredIds.has(ev._id));
    return (distinct.length >= 3 ? distinct : rawUpcoming).slice(0, 3);
  }, [featured, rawUpcoming]);

  const wishlistedIds = useMemo(
    () => new Set((wishlistRes?.data || []).map((w) => w.event?._id).filter(Boolean)),
    [wishlistRes?.data]
  );

  const toggleWishlist = (id) => wishlistMutation.mutate(id);

  return (
    <div>
      {/* 1. Asymmetric Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F3F1FF]/75 via-white to-[#F8FAFC] border-b border-[#E5E7EB]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-[#6D4AFF]/[0.07] blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#6D4AFF]/20 text-xs font-semibold text-[#6D4AFF] shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Live Discovery &amp; Instant Passes Across India</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-extrabold text-[#111827] tracking-[-0.03em] leading-[1.06]">
                Life happens{' '}
                <span className="text-[#6D4AFF]">live.</span>
              </h1>
              <p className="text-lg sm:text-xl font-semibold text-[#374151]">
                Discover experiences worth showing up for.
              </p>
              <p className="text-sm sm:text-base text-[#64748B] max-w-xl leading-relaxed">
                Explore handpicked concerts, developer summits, design clinics, comedy nights, and free community gatherings—with transparent seat availability and instant scannable QR tickets.
              </p>
            </div>

            {/* Integrated Search & Location Selector */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-white p-2 rounded-2xl border border-[#E5E7EB] shadow-card flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search live events..."
                  aria-label="Search events"
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-transparent rounded-xl focus:outline-none text-[#111827] placeholder:text-[#94A3B8]"
                />
              </div>

              <div className="relative sm:w-44 border-t sm:border-t-0 sm:border-l border-[#E5E7EB] pt-2 sm:pt-0 sm:pl-2">
                <MapPin className="w-4 h-4 text-[#6D4AFF] absolute left-3 sm:left-4 top-5 sm:top-3.5 pointer-events-none" />
                <select
                  aria-label="Select location"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 text-sm bg-transparent rounded-xl text-[#111827] focus:outline-none cursor-pointer"
                >
                  <option value="">All India</option>
                  {POPULAR_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </select>
              </div>

              <Button type="submit" size="md" className="shrink-0 sm:px-5">
                Explore Events
              </Button>
            </form>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/about#for-organizers"
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                Host an Event <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {stats && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] pl-1">
                  <span>
                    <strong className="text-[#111827]">{stats.upcomingEvents}</strong> live events
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>
                    <strong className="text-[#111827]">{stats.activeCategories}</strong> categories
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>
                    <strong className="text-[#111827]">{stats.citiesCount}</strong> cities
                  </span>
                </div>
              )}
            </div>
          </motion.div>

          {/* Asymmetric Bento Visual Composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="grid grid-cols-12 gap-3.5 items-stretch">
              <div className="col-span-7 relative rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-card aspect-[4/5] bg-[#F8FAFC]">
                <img
                  src={HERO_IMAGES.lead}
                  alt="Audience enjoying a live festival performance"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#111827]/55 via-transparent to-[#111827]/35"
                />
                <div className="absolute top-4 left-4 right-4 text-white">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111827]/55 backdrop-blur-md text-[11px] font-medium">
                    <Sparkles className="w-3 h-3 text-[#DDD6FE]" /> Concerts &amp; Festivals
                  </span>
                </div>
              </div>

              <div className="col-span-5 flex flex-col gap-3.5">
                <div className="flex-1 rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft bg-[#F8FAFC] relative min-h-[145px]">
                  <img
                    src={HERO_IMAGES.topRight}
                    alt="Friends gathered at a community evening experience"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft bg-[#F8FAFC] relative min-h-[145px]">
                  <img
                    src={HERO_IMAGES.bottomRight}
                    alt="Speaker presenting at a technology forum"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Floating Mini Verification Badge */}
            <div className="hidden sm:flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/95 backdrop-blur border border-[#E5E7EB] shadow-elevated absolute -bottom-4 left-6">
              <div className="w-9 h-9 rounded-xl bg-[#F3F1FF] text-[#6D4AFF] flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#111827]">Instant QR Entry Passes</p>
                <p className="text-[11px] text-[#64748B]">Issued immediately upon booking confirmation</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Popular Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                Browse By Interest
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Popular Event Categories
              </h2>
            </div>
            <Link
              to="/categories"
              className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              All categories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {categories.slice(0, 10).map((cat) => {
              const { Icon, tint } = getCategoryVisual(cat);
              return (
                <Link key={cat._id} to={`/events?category=${cat._id}`} className="group">
                  <Card className="p-4 h-full hover:shadow-card hover:border-[#6D4AFF]/45 hover:-translate-y-0.5 transition-all flex items-center gap-3.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0 group-hover:scale-105 transition-transform"
                      style={{ backgroundColor: tint }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#111827] group-hover:text-[#6D4AFF] transition-colors line-clamp-1">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {cat.eventCount ?? 0} upcoming
                      </p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Featured Experiences */}
      <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                Editor&apos;s Selection
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Featured Experiences
              </h2>
            </div>
            <Link
              to="/featured"
              className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              View featured <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingFeatured ? (
            <EventCardSkeletonGrid count={3} />
          ) : (
            <AdaptiveEventCollection
              events={featured}
              defaultVariant="featured"
              twoColVariant="featured"
              eagerFirst
              wishlistedIds={wishlistedIds}
              onToggleWishlist={toggleWishlist}
              fallback={
                <CuratedEmptyAlternative
                  title="Featured curation updates weekly"
                  description="Browse our full directory of upcoming concerts, workshops, and summits."
                />
              }
            />
          )}
        </div>
      </SectionReveal>

      {/* 4. Adaptive Weekend Spotlight (Zero Orphan Columns) */}
      <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
              Saturday &amp; Sunday Plans
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
              {weekendEvents.length === 1 ? 'Weekend Spotlight' : 'Happening This Weekend'}
            </h2>
          </div>
          <Link
            to="/events?weekend=true"
            className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            {weekendEvents.length > 0 ? 'See weekend events' : 'Explore upcoming'}{' '}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingWeekend ? (
          <EventCardSkeletonGrid count={3} />
        ) : (
          <AdaptiveEventCollection
            events={weekendEvents}
            wishlistedIds={wishlistedIds}
            onToggleWishlist={toggleWishlist}
            fallback={
              <CuratedEmptyAlternative
                title="No sessions scheduled for this weekend yet"
                description="Explore upcoming concerts, AI summits, and creative workshops opening next week."
                ctaTo="/events?sort=date_asc"
                ctaLabel="View Next Week's Calendar"
              />
            }
          />
        )}
      </SectionReveal>

      {/* 5. Trending Experiences — Accessible Interactive Carousel */}
      <SectionReveal className="bg-[#F3F1FF]/55 border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                Community Highlights
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Trending Experiences
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {trending.length > 3 && (
                <div className="hidden sm:flex items-center gap-1.5 mr-2">
                  <button
                    type="button"
                    onClick={() => scrollTrendingRail(-1)}
                    aria-label="Scroll trending events left"
                    className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors shadow-sm"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTrendingRail(1)}
                    aria-label="Scroll trending events right"
                    className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors shadow-sm"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              <Link
                to="/trending"
                className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1"
              >
                See trending <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {loadingTrending ? (
            <EventCardSkeletonGrid count={3} />
          ) : trending.length <= 3 ? (
            <AdaptiveEventCollection
              events={trending}
              defaultVariant="trending"
              wishlistedIds={wishlistedIds}
              onToggleWishlist={toggleWishlist}
            />
          ) : (
            <div
              ref={trendingRailRef}
              className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
              aria-label="Trending experiences carousel"
            >
              {trending.map((event, idx) => (
                <div
                  key={event._id}
                  className="snap-start shrink-0 w-[86%] sm:w-[48%] lg:w-[31.8%]"
                >
                  <EventCard
                    event={event}
                    variant="trending"
                    rank={event.bookingCount > 0 ? idx + 1 : null}
                    wishlisted={wishlistedIds.has(event._id)}
                    onToggleWishlist={toggleWishlist}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionReveal>

      {/* 6. Honest Location-Aware Upcoming Events */}
      {(loadingUpcoming || upcoming.length > 0 || city) && (
        <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                {city ? `Filtered to ${city}` : 'Nationwide Calendar'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                {city ? `Upcoming Events in ${city}` : 'Upcoming Events Across India'}
              </h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setCity('')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors ${
                  !city
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                All India
              </button>
              {['Bengaluru', 'Mumbai', 'New Delhi', 'Hyderabad', 'Pune'].map((cName) => (
                <button
                  key={cName}
                  type="button"
                  onClick={() => setCity(city === cName ? '' : cName)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors ${
                    city === cName
                      ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                      : 'bg-white text-[#64748B] border-[#E5E7EB] hover:border-[#6D4AFF]/40 hover:text-[#111827]'
                  }`}
                >
                  {cName}
                </button>
              ))}
              <Link
                to={city ? `/events?city=${encodeURIComponent(city)}` : '/events?sort=date_asc'}
                className="text-xs font-semibold text-[#6D4AFF] hover:underline whitespace-nowrap pl-2 inline-flex items-center gap-1"
              >
                Full schedule <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {loadingUpcoming ? (
            <EventCardSkeletonGrid count={3} />
          ) : upcoming.length === 0 ? (
            <CuratedEmptyAlternative
              title={`No upcoming events scheduled in ${city} right now`}
              description="Switch back to All India or explore featured concerts and summits in nearby hubs."
              ctaTo="/events"
              ctaLabel="Browse All Cities"
            />
          ) : (
            <AdaptiveEventCollection
              events={upcoming}
              wishlistedIds={wishlistedIds}
              onToggleWishlist={toggleWishlist}
            />
          )}
        </SectionReveal>
      )}

      {/* 7. Free Community Experiences — Horizontal Compact Variant */}
      {(loadingFree || freeEvents.length > 0) && (
        <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                  Zero Entry Fee
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                  Free Events &amp; Community Meetups
                </h2>
              </div>
              <Link
                to="/events?pricing=free"
                className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Explore free events <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loadingFree ? (
              <EventCardSkeletonGrid count={4} />
            ) : freeEvents.length === 1 ? (
              <EventCard
                event={freeEvents[0]}
                variant="spotlight"
                wishlisted={wishlistedIds.has(freeEvents[0]._id)}
                onToggleWishlist={toggleWishlist}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {freeEvents.slice(0, 4).map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    variant="horizontal"
                    wishlisted={wishlistedIds.has(event._id)}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>
            )}
          </div>
        </SectionReveal>
      )}

      {/* 8. Explore By City */}
      <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
              Destinations Across India
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">Explore by City</h2>
          </div>
          <Link to="/events" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
            View all locations <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {(topCities.length > 0
            ? topCities
            : POPULAR_CITIES.map((name) => ({ city: name, count: null }))
          ).map((entry) => (
            <Link
              key={entry.city}
              to={`/events?city=${encodeURIComponent(entry.city)}`}
              className="group p-4 rounded-2xl bg-white border border-[#E5E7EB] hover:border-[#6D4AFF] hover:shadow-card transition-all flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#111827] group-hover:text-[#6D4AFF] truncate">
                  {entry.city}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {entry.count ? `${entry.count} events` : 'Discover events'}
                </p>
              </div>
              <MapPin className="w-4 h-4 text-[#94A3B8] group-hover:text-[#6D4AFF] shrink-0" />
            </Link>
          ))}
        </div>
      </SectionReveal>

      {/* 9 & 10. How Eventify Works + Why Choose Eventify */}
      <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                Simple &amp; Transparent
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
                From discovery to venue entry in three steps
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed">
                Every booking checks live remaining capacity, locks in your ticket price snapshot, and delivers scannable passes instantly.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: '01',
                  icon: Compass,
                  title: 'Discover Events',
                  body: 'Search by category, city, weekend schedule, or budget with real-time seat visibility.'
                },
                {
                  step: '02',
                  icon: ShieldCheck,
                  title: 'Book Safely',
                  body: 'Reserve free passes instantly or complete checkout with verified payment status.'
                },
                {
                  step: '03',
                  icon: QrCode,
                  title: 'Scan at Entry',
                  body: 'Access signed QR tickets and downloadable PDF passes anytime in your portal.'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="p-6 space-y-3 hover:shadow-card transition-shadow">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#F3F1FF] text-[#6D4AFF] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-[#94A3B8]">{item.step}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#111827]">{item.title}</h3>
                    <p className="text-sm text-[#64748B] leading-relaxed">{item.body}</p>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-[#E5E7EB]">
            {[
              {
                icon: Ticket,
                title: 'Live Seat Accuracy',
                desc: 'Atomic seat decrements ensure capacity is never oversold when tickets move fast.'
              },
              {
                icon: CalendarClock,
                title: 'Flexible Cancellation',
                desc: 'Cancel eligible bookings directly before start time with automatic seat release.'
              },
              {
                icon: Zap,
                title: 'Instant PDF Passes',
                desc: 'Download clean venue-ready PDF tickets carrying verifiable QR codes.'
              },
              {
                icon: Users,
                title: 'Built for Organizers',
                desc: 'Publish listings, monitor revenue analytics, export CSV lists, and scan passes.'
              }
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="p-5 rounded-2xl bg-white border border-[#E5E7EB] space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#6D4AFF]/10 text-[#6D4AFF] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-semibold text-sm text-[#111827]">{feat.title}</h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </SectionReveal>

      {/* 11. Organizer Promo Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="rounded-3xl bg-gradient-to-br from-[#111827] via-[#1E1B4B] to-[#312E81] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-elevated">
          <div className="space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-[#DDD6FE]">
              <Sparkles className="w-3.5 h-3.5" /> Eventify Organizer Studio
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Hosting a concert, conference, or local workshop?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Manage ticket inventory, launch promo codes, monitor booking trends, export attendee lists, and scan digital QR tickets right at the gate.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-200 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" /> Seat &amp; inventory control
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" /> One-click CSV attendee exports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" /> QR duplicate-entry protection
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to={isAuthenticated ? '/dashboard/profile' : '/register'}
              className={buttonClasses({
                size: 'lg',
                className: '!bg-white !text-[#111827] hover:!bg-[#F8FAFC]'
              })}
            >
              Start Hosting Events
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/about#for-organizers"
              className={buttonClasses({
                variant: 'outline',
                size: 'lg',
                className: '!bg-white/10 !text-white !border-white/25 hover:!bg-white/20'
              })}
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>

      {/* 12. Newsletter + Frequently Asked Questions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-14">
        <Card className="p-8 sm:p-10 bg-gradient-to-br from-[#F3F1FF]/55 via-white to-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Weekly Event Digest
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#111827]">
              Never miss weekend concerts, workshops, or free meetups
            </h2>
            <p className="text-sm text-[#64748B]">
              Subscribe for weekly curated event highlights across your favorite cities.
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[400px]">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Newsletter email address"
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/25"
            />
            <Button type="submit" loading={newsletterMutation.isPending} className="shrink-0">
              Subscribe
            </Button>
          </form>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Got Questions?</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-[#64748B]">
              Quick answers about bookings, digital QR passes, and refunds.
            </p>
            <Link to="/faq" className="text-sm font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-2">
              View all FAQs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={HOME_FAQS} />
          </div>
        </div>
      </section>
    </div>
  );
}
