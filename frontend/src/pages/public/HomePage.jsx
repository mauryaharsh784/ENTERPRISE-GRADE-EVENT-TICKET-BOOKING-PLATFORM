import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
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
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, newsletterApi, wishlistApi } from '../../api/services';
import { EventCard, getResponsiveEventGridClass } from '../../components/events/EventCard';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import { Badge, Button, Card, EmptyState, EventCardSkeletonGrid } from '../../components/ui/Primitives';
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
    a: 'Every ticket carries a signed QR identifier. Organizers scan it once from Organizer Studio to admit guests and block duplicate entries.'
  }
];

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: featuredRes, isLoading: loadingFeatured } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const { data: trendingRes, isLoading: loadingTrending } = useQuery({
    queryKey: ['events', 'trending'],
    queryFn: () => eventsApi.trending({ limit: 6 })
  });

  const { data: upcomingRes, isLoading: loadingUpcoming } = useQuery({
    queryKey: ['events', 'home-upcoming'],
    queryFn: () => eventsApi.search({ sort: 'date_asc', limit: 4 })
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
    onError: () => toast.error('Please log in to save events to your wishlist')
  });

  const newsletterMutation = useMutation({
    mutationFn: (email) => newsletterApi.subscribe(email),
    onSuccess: (res) => {
      toast.success(res.message || 'Subscribed to Eventify updates!');
      setNewsletterEmail('');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Unable to subscribe right now'))
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate(`/events?${params.toString()}`);
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    newsletterMutation.mutate(newsletterEmail.trim());
  };

  const featured = featuredRes?.data || [];
  const trending = trendingRes?.data || [];
  const upcoming = upcomingRes?.data || [];
  const weekendEvents = weekendRes?.data || [];
  const freeEvents = freeRes?.data || [];
  const categories = categoriesRes?.data || [];
  const stats = statsRes?.data;
  const topCities = stats?.topCities || [];
  const wishlistedIds = new Set((wishlistRes?.data || []).map((w) => w.event?._id));

  return (
    <div>
      {/* 1. Cinematic Hero Section */}
      <section className="relative bg-gradient-to-b from-[#F8FAFC] via-white to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5E7EB] shadow-sm text-xs font-medium text-[#6D4AFF]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Trusted live event ticketing with instant QR passes</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight text-[#111827] leading-[1.1]">
                Discover unforgettable live events near you
              </h1>

              <p className="text-base sm:text-lg text-[#64748B] max-w-2xl mx-auto lg:mx-0">
                From flagship technology summits and intimate acoustic concerts to hands-on design workshops and weekend comedy nights—book verified seats in seconds.
              </p>

              {/* Search Bar + Location Selector */}
              <form
                onSubmit={handleSearch}
                className="bg-white border border-[#E5E7EB] rounded-2xl p-2 shadow-card flex flex-col sm:flex-row gap-2"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
                  <Search className="w-4 h-4 text-[#64748B] shrink-0" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search events, artists, or venues..."
                    aria-label="Search events"
                    className="w-full text-sm text-[#111827] placeholder-[#64748B] focus:outline-none"
                  />
                </div>

                <div className="sm:w-48 flex items-center gap-2 px-3 py-2 sm:border-l border-[#E5E7EB]">
                  <MapPin className="w-4 h-4 text-[#6D4AFF] shrink-0" />
                  <select
                    aria-label="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-sm bg-transparent text-[#111827] focus:outline-none"
                  >
                    <option value="">All Cities</option>
                    {POPULAR_CITIES.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                </div>

                <Button type="submit" size="lg" className="sm:px-6 shrink-0">
                  Search Events
                </Button>
              </form>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <Link to="/events">
                  <Button size="md">
                    <Compass className="w-4 h-4" />
                    Explore Events
                  </Button>
                </Link>
                <Link to="/events?pricing=free">
                  <Button variant="outline" size="md">
                    Free Community Events
                  </Button>
                </Link>
                {stats?.upcomingEvents > 0 && (
                  <span className="text-xs font-medium text-[#64748B] px-2">
                    <strong className="text-[#111827]">{stats.upcomingEvents}</strong> upcoming events across{' '}
                    <strong className="text-[#111827]">{stats.citiesCount}</strong> cities
                  </span>
                )}
              </div>
            </motion.div>

            {/* Right Framed Photography Grid */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="space-y-3.5">
                <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[4/3] bg-[#F8FAFC]">
                  <img
                    src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80"
                    alt="Live concert crowd enjoying stage lights"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[16/10] bg-[#F8FAFC]">
                  <img
                    src="https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=80"
                    alt="Hands-on creative design workshop"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-3.5 pt-6">
                <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[16/10] bg-[#F8FAFC]">
                  <img
                    src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80"
                    alt="Keynote speaker at technology conference"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[4/3] bg-[#F8FAFC]">
                  <img
                    src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80"
                    alt="Weekend food and culinary market experience"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Quick Category Pills */}
          {categories.length > 0 && (
            <div className="mt-10 max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-2">
              {categories.slice(0, 6).map((cat) => {
                const { Icon } = getCategoryVisual(cat);
                return (
                  <Link
                    key={cat._id}
                    to={`/events?category=${cat._id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap bg-white hover:bg-[#6D4AFF]/5 text-[#64748B] hover:text-[#6D4AFF] border border-[#E5E7EB] transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#6D4AFF]" />
                    <span>{cat.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 2. Featured Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Curated Picks</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">Featured Events</h2>
          </div>
          <Link
            to="/featured"
            className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingFeatured ? (
          <EventCardSkeletonGrid count={3} />
        ) : featured.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No featured events right now"
            description="Explore all upcoming events across categories."
            action={
              <Link to="/events">
                <Button variant="outline">Browse All Events</Button>
              </Link>
            }
          />
        ) : (
          <div className={getResponsiveEventGridClass(featured.length)}>
            {featured.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                eagerImage
                wishlisted={wishlistedIds.has(event._id)}
                onToggleWishlist={(id) => wishlistMutation.mutate(id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Popular Categories */}
      {categories.length > 0 && (
        <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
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

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.slice(0, 10).map((cat) => {
                const { Icon } = getCategoryVisual(cat);
                return (
                  <Link key={cat._id} to={`/events?category=${cat._id}`} className="group">
                    <Card className="p-4 h-full hover:shadow-card hover:border-[#6D4AFF]/40 transition-all flex flex-col justify-between gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                        style={{ backgroundColor: cat.color || '#6D4AFF' }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827] group-hover:text-[#6D4AFF] transition-colors">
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
          </div>
        </section>
      )}

      {/* 4. Happening This Weekend */}
      {(loadingWeekend || weekendEvents.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                Make Plans Now
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Happening This Weekend
              </h2>
            </div>
            <Link
              to="/events?weekend=true"
              className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              See weekend events <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingWeekend ? (
            <EventCardSkeletonGrid count={4} />
          ) : (
            <div className={getResponsiveEventGridClass(weekendEvents.length)}>
              {weekendEvents.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  wishlisted={wishlistedIds.has(event._id)}
                  onToggleWishlist={(id) => wishlistMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Trending Experiences */}
      <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Popular Now</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Trending Experiences
              </h2>
            </div>
            <Link
              to="/trending"
              className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              See trending <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingTrending ? (
            <EventCardSkeletonGrid count={3} />
          ) : (
            <div className={getResponsiveEventGridClass(trending.length)}>
              {trending.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  wishlisted={wishlistedIds.has(event._id)}
                  onToggleWishlist={(id) => wishlistMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Upcoming Events */}
      {(loadingUpcoming || upcoming.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                On the Calendar
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                Upcoming Events Near You
              </h2>
            </div>
            <Link
              to="/events?sort=date_asc"
              className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Browse schedule <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingUpcoming ? (
            <EventCardSkeletonGrid count={4} />
          ) : (
            <div className={getResponsiveEventGridClass(upcoming.length)}>
              {upcoming.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  wishlisted={wishlistedIds.has(event._id)}
                  onToggleWishlist={(id) => wishlistMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 7. Free Community Events */}
      {(loadingFree || freeEvents.length > 0) && (
        <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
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
            ) : (
              <div className={getResponsiveEventGridClass(freeEvents.length)}>
                {freeEvents.map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    wishlisted={wishlistedIds.has(event._id)}
                    onToggleWishlist={(id) => wishlistMutation.mutate(id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 8. Explore By City */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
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
                {entry.count !== null && (
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {entry.count} event{entry.count === 1 ? '' : 's'}
                  </p>
                )}
              </div>
              <MapPin className="w-4 h-4 text-[#64748B] group-hover:text-[#6D4AFF] shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      {/* 9. How Eventify Works + Why Choose Eventify */}
      <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
              Simple From Start to Gate
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">How Eventify Works</h2>
            <p className="text-sm text-[#64748B]">
              Book verified live experiences in three straightforward steps with transparent pricing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-[#6D4AFF]/10 text-[#6D4AFF] flex items-center justify-center">
                  <Search className="w-5 h-5" />
                </span>
                <Badge tone="primary">Step 01</Badge>
              </div>
              <h3 className="font-bold text-lg text-[#111827]">Discover &amp; Pick Seats</h3>
              <p className="text-sm text-[#64748B]">
                Filter upcoming concerts, workshops, and summits by city, date, category, or free entry with live seat availability.
              </p>
            </Card>

            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <Badge tone="success">Step 02</Badge>
              </div>
              <h3 className="font-bold text-lg text-[#111827]">Secure Razorpay Checkout</h3>
              <p className="text-sm text-[#64748B]">
                Reserve seats instantly, apply organizer promo codes, and complete verified test-mode checkout with automatic failure protection.
              </p>
            </Card>

            <Card className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6] flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </span>
                <Badge tone="primary">Step 03</Badge>
              </div>
              <h3 className="font-bold text-lg text-[#111827]">Arrive With Your QR Pass</h3>
              <p className="text-sm text-[#64748B]">
                Open your digital pass in-app or download the PDF ticket—each pass is verified at the gate for fast check-in.
              </p>
            </Card>
          </div>

          {/* Why Choose Eventify */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
            {[
              { icon: Zap, title: 'Live Seat Accuracy', desc: 'No double-booked seats—inventory updates the moment you book or cancel.' },
              { icon: Ticket, title: 'Instant PDF & QR Passes', desc: 'Access downloadable tickets anytime inside your Customer Portal.' },
              { icon: CalendarClock, title: 'Flexible Cancellations', desc: 'Cancel eligible bookings directly before an event begins.' },
              { icon: Users, title: 'Built for Organizers', desc: 'Host events, scan guest QR codes, and export attendee CSV lists cleanly.' }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="p-5 rounded-2xl bg-white border border-[#E5E7EB] space-y-2">
                  <Icon className="w-5 h-5 text-[#6D4AFF]" />
                  <h4 className="font-semibold text-sm text-[#111827]">{item.title}</h4>
                  <p className="text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Organizer Promotional Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl bg-[#111827] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
              For Event Creators &amp; Teams
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Host your next summit, concert, or workshop on Eventify
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Publish events with custom banners, adjust seat capacity, create promo codes, monitor live revenue charts, and scan QR tickets at entry.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Dedicated Organizer Studio
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Attendee CSV Exports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Real-Time Check-In Verification
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/dashboard/profile">
              <Button size="lg" className="bg-[#6D4AFF] hover:bg-[#5B38F2]">
                Apply as Organizer
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="outline" size="lg" className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20">
                Learn More
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 11. Newsletter + Frequently Asked Questions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-14">
        <Card className="p-8 sm:p-10 bg-gradient-to-br from-[#F8FAFC] to-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Weekly Event Digest
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#111827]">
              Never miss weekend concerts, workshops, or free meetups
            </h2>
            <p className="text-sm text-[#64748B]">
              Get curated upcoming event picks and new city launches straight to your inbox.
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
