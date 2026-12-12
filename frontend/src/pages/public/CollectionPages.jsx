import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Info,
  MapPin,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  TrendingUp,
  Users
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi } from '../../api/services';
import {
  AdaptiveEventCollection,
  CuratedEmptyAlternative,
  EventCard
} from '../../components/events/EventCard';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import { Button, Card, EventCardSkeletonGrid, SectionReveal } from '../../components/ui/Primitives';
import { getCategoryVisual } from '../../utils/categoryIcons';

const ABOUT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1522158637959-30385a09e0da?auto=format&fit=crop&w=1200&q=80';
const ABOUT_STORY_IMAGE =
  'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1000&q=80';

export function FeaturedEventsPage() {
  const [selectedCat, setSelectedCat] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['events', 'featured', 'all'],
    queryFn: () => eventsApi.featured({ limit: 24 })
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: upcomingRes } = useQuery({
    queryKey: ['events', 'featured-upcoming-extra'],
    queryFn: () => eventsApi.search({ sort: 'date_asc', limit: 4 })
  });

  const events = data?.data || [];
  const categories = categoriesRes?.data || [];
  const featuredIds = new Set(events.map((e) => e._id));
  const upcomingExtra = (upcomingRes?.data || [])
    .filter((ev) => !featuredIds.has(ev._id))
    .slice(0, 3);

  const spotlight = events[0];
  const remainingEvents = selectedCat
    ? events.filter((ev) => ev.category?._id === selectedCat)
    : events.slice(1);
  const editorsPicks = events.slice(1, 3);

  return (
    <div className="space-y-16">
      {/* Editorial Spotlight Hero */}
      <section className="bg-gradient-to-br from-[#F3F1FF]/70 via-white to-[#F8FAFC] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#6D4AFF]/20 text-xs font-semibold text-[#6D4AFF] shadow-sm">
              <Award className="w-3.5 h-3.5" /> Editor&apos;s Selection
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-[-0.03em]">
              Featured Events
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              Handpicked concerts, developer summits, arts evenings, and interactive workshops across India.
            </p>
          </div>

          {spotlight && (
            <EventCard event={spotlight} variant="spotlight" eagerImage />
          )}
        </div>
      </section>

      {/* Editor's Picks Horizontal Showcase */}
      {editorsPicks.length > 0 && (
        <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Editor&apos;s Picks</p>
            <h2 className="text-2xl font-bold text-[#111827] mt-1">Standout Upcoming Shows</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {editorsPicks.map((ev) => (
              <EventCard key={ev._id} event={ev} variant="horizontal" />
            ))}
          </div>
        </SectionReveal>
      )}

      {/* Filterable Featured Collection */}
      <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">By Category</p>
              <h2 className="text-2xl font-bold text-[#111827] mt-1">Featured Collection</h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat('')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors ${
                  !selectedCat
                    ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                All Highlights
              </button>
              {categories.slice(0, 6).map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setSelectedCat(selectedCat === cat._id ? '' : cat._id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors ${
                    selectedCat === cat._id
                      ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                      : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <EventCardSkeletonGrid count={3} />
          ) : (
            <AdaptiveEventCollection
              events={remainingEvents.length > 0 ? remainingEvents : events}
              defaultVariant="featured"
              twoColVariant="featured"
              fallback={
                <CuratedEmptyAlternative
                  title="No featured events match this category"
                  description="Explore our full event catalog across all categories."
                />
              }
            />
          )}
        </div>
      </SectionReveal>

      {/* Upcoming Experiences + Explore CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-10">
        {upcomingExtra.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">More Soon</p>
                <h2 className="text-2xl font-bold text-[#111827] mt-1">Upcoming Experiences</h2>
              </div>
              <Link to="/events" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
                Explore all events <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <AdaptiveEventCollection events={upcomingExtra} />
          </div>
        )}

        <Card className="p-8 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#111827]">Looking for events in a specific city?</h3>
            <p className="text-sm text-[#64748B]">Search dates, ticket tiers, and local venues across 10 cities.</p>
          </div>
          <Link to="/events">
            <Button size="lg">Explore All Events</Button>
          </Link>
        </Card>
      </section>
    </div>
  );
}

export function TrendingEventsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['events', 'trending', 'all'],
    queryFn: () => eventsApi.trending({ limit: 18 })
  });

  const { data: popularRes } = useQuery({
    queryKey: ['events', 'most-booked'],
    queryFn: () => eventsApi.search({ sort: 'popular', limit: 4 })
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: statsRes } = useQuery({
    queryKey: ['events', 'stats'],
    queryFn: () => (eventsApi.stats ? eventsApi.stats() : Promise.resolve({ data: null }))
  });

  const events = data?.data || [];
  const mostBooked = popularRes?.data || [];
  const categories = categoriesRes?.data || [];
  const topCities = statsRes?.data?.topCities || [];

  const hasConfirmedBookings = events.some((ev) => (ev.bookingCount || 0) > 0);
  const topSpotlight = events[0];
  const restTrending = events.slice(1);

  const nextWeekCutoff = Date.now() + 10 * 24 * 60 * 60 * 1000;
  const thisWeekEvents = events.filter((ev) => new Date(ev.startDate).getTime() <= nextWeekCutoff).slice(0, 4);

  const demandBadgeFn = (ev) => (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#111827] text-[11px] font-semibold shadow-sm">
      <TrendingUp className="w-3 h-3 text-[#6D4AFF]" />
      {ev.bookingCount > 0 ? `${ev.bookingCount} confirmed` : 'Curated pick'}
    </span>
  );

  return (
    <div className="space-y-16">
      {/* Distinctive Trending Header + Top Spotlight */}
      <section className="bg-gradient-to-br from-[#F3F1FF] via-white to-[#F8FAFC] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111827] text-white text-xs font-semibold shadow-sm">
                <Flame className="w-3.5 h-3.5 text-[#F59E0B]" />{' '}
                {hasConfirmedBookings ? 'Ranked by Live Bookings' : 'Curated Momentum Picks'}
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-[-0.03em]">
                Trending Events
              </h1>
              <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                {hasConfirmedBookings
                  ? 'Updated dynamically from confirmed ticket activity and organizer featured highlights.'
                  : 'Curated upcoming shows highlighted across organizers and categories while fresh reservations open.'}
              </p>
            </div>
            <Link to="/events?sort=popular" className="shrink-0">
              <Button variant="outline">
                Browse Popular Sort <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {topSpotlight && (
            <EventCard
              event={topSpotlight}
              variant="spotlight"
              eagerImage
              badgeExtra={demandBadgeFn(topSpotlight)}
            />
          )}
        </div>
      </section>

      {/* Trending Lineup */}
      <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Top Selections</p>
            <h2 className="text-2xl font-bold text-[#111827] mt-1">
              {hasConfirmedBookings ? 'Trending Now' : 'Curated Recommendations'}
            </h2>
          </div>
          <Link to="/events?sort=date_asc" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
            Full calendar <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <EventCardSkeletonGrid count={3} />
        ) : (
          <AdaptiveEventCollection
            events={restTrending.length > 0 ? restTrending : events}
            defaultVariant="trending"
            badgeExtraFn={demandBadgeFn}
            fallback={
              <CuratedEmptyAlternative
                title="Curated picks update as new events publish"
                description="Browse the full directory of upcoming concerts, tech summits, and workshops."
              />
            }
          />
        )}
      </SectionReveal>

      {/* Happening Soon (This Week Horizontal Cards) + Popular Now */}
      <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {thisWeekEvents.length > 0 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Coming Up Soon</p>
                <h2 className="text-2xl font-bold text-[#111827] mt-1">Happening in the Next 10 Days</h2>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {thisWeekEvents.map((ev) => (
                  <EventCard
                    key={ev._id}
                    event={ev}
                    variant="horizontal"
                    badgeExtra={demandBadgeFn(ev)}
                  />
                ))}
              </div>
            </div>
          )}

          {mostBooked.some((ev) => (ev.bookingCount || 0) > 0) && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">By Confirmed Reservations</p>
                <h2 className="text-2xl font-bold text-[#111827] mt-1">Most Booked Right Now</h2>
              </div>
              <AdaptiveEventCollection
                events={mostBooked.filter((ev) => (ev.bookingCount || 0) > 0)}
                defaultVariant="trending"
                badgeExtraFn={demandBadgeFn}
              />
            </div>
          )}

          {/* Trending Categories + Active Cities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-lg text-[#111827]">Trending Categories</h3>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const { Icon } = getCategoryVisual(cat);
                  return (
                    <Link
                      key={cat._id}
                      to={`/events?category=${cat._id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] text-xs font-medium text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#6D4AFF]" />
                      {cat.name}
                    </Link>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-lg text-[#111827]">Popular Cities</h3>
              <div className="flex flex-wrap gap-2">
                {(topCities.length > 0
                  ? topCities
                  : [{ city: 'Bengaluru' }, { city: 'Mumbai' }, { city: 'New Delhi' }, { city: 'Hyderabad' }, { city: 'Pune' }]
                ).map((c) => (
                  <Link
                    key={c.city}
                    to={`/events?city=${encodeURIComponent(c.city)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] text-xs font-medium text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#6D4AFF]" />
                    {c.city}
                    {c.count ? <span className="text-[#64748B]">({c.count})</span> : null}
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </SectionReveal>
    </div>
  );
}

const ABOUT_FAQS = [
  {
    q: 'How does Eventify keep ticket availability accurate?',
    a: 'Every booking updates available seat counts atomically on confirmation and releases unpaid holds cleanly if payment fails or expires.'
  },
  {
    q: 'How do organizers apply to host events?',
    a: 'Signed-in customers can submit an Organizer Application from My Profile. Once reviewed by a platform administrator, Organizer Studio unlocks automatically.'
  },
  {
    q: 'Can attendees download PDF copies of their tickets?',
    a: 'Yes. Every confirmed booking issues downloadable PDF passes alongside scannable QR codes inside My Bookings and Digital Tickets.'
  },
  {
    q: 'Are payments and cancellations supported end-to-end?',
    a: 'Paid checkouts use server-verified Razorpay Test Mode orders, and pre-event cancellations immediately invalidate passes, restore seats, and queue refund records.'
  }
];

export function AboutPage() {
  const { data: statsRes } = useQuery({
    queryKey: ['events', 'stats'],
    queryFn: () => (eventsApi.stats ? eventsApi.stats() : Promise.resolve({ data: null }))
  });

  const stats = statsRes?.data;

  return (
    <div className="space-y-16">
      {/* Punchy Hero + Unique Photography */}
      <section className="bg-gradient-to-br from-[#F3F1FF]/70 via-white to-[#F8FAFC] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#6D4AFF]/20 text-xs font-semibold text-[#6D4AFF] shadow-sm">
              <Sparkles className="w-3.5 h-3.5" /> About Eventify
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-[-0.03em] leading-[1.08]">
              Live experiences, built on trust.
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              Eventify is an interactive event discovery and ticket-booking demonstration platform engineered to make live ticketing clear for attendees and effortless for organizers.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/events">
                <Button size="lg">Explore Events</Button>
              </Link>
              <Link to="/contact">
                <Button variant="outline" size="lg">Contact Support</Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-elevated aspect-[16/10] bg-[#F8FAFC]">
              <img
                src={ABOUT_HERO_IMAGE}
                alt="Audience cheering at an evening live stage"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Platform Stats Backed By Database */}
      {stats && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.upcomingEvents}</p>
              <p className="text-sm font-semibold text-[#111827]">Published Upcoming Events</p>
              <p className="text-xs text-[#64748B]">Live inventory open for reservation</p>
            </Card>
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.activeCategories}</p>
              <p className="text-sm font-semibold text-[#111827]">Event Categories</p>
              <p className="text-xs text-[#64748B]">Concerts, tech summits, workshops &amp; more</p>
            </Card>
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.citiesCount}</p>
              <p className="text-sm font-semibold text-[#111827]">Active Cities</p>
              <p className="text-xs text-[#64748B]">Major Indian cultural &amp; tech centers</p>
            </Card>
          </div>
        </section>
      )}

      {/* Brand Story, Mission & Vision */}
      <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-card aspect-[4/3] bg-[#F8FAFC]">
          <img
            src={ABOUT_STORY_IMAGE}
            alt="Community audience inside a modern auditorium"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Platform Vision</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
              Fair ticket availability without hidden surprises
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              Too many ticketing flows break down during popular launches with oversold seats, ambiguous cancellations, and fragmented check-in tools. Eventify unites discovery, verified checkouts, instant digital QR passes, and organizer operations in one cohesive product.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Card className="p-5 space-y-2">
              <h3 className="font-bold text-base text-[#111827]">Our Mission</h3>
              <p className="text-sm text-[#64748B]">
                Give attendees instant access to real seat inventory, transparent prices, and stress-free cancellations while empowering hosts with real-time tools.
              </p>
            </Card>
            <Card className="p-5 space-y-2">
              <h3 className="font-bold text-base text-[#111827]">Our Focus</h3>
              <p className="text-sm text-[#64748B]">
                High-craft light-theme design paired with reliable ticketing, server-verified Razorpay Test Mode checkouts, and scannable gate admission.
              </p>
            </Card>
          </div>
        </div>
      </SectionReveal>

      {/* Core Values */}
      <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">What Sets Eventify Apart</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
              Engineered for every attendee, organizer, and admin
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: 'Protected Checkout',
                desc: 'Payments use server-side signature verification, and expired holds release seats cleanly.'
              },
              {
                icon: QrCode,
                title: 'Instant QR & PDF Passes',
                desc: 'Digital passes generate on confirmation with one-scan gate admission validation.'
              },
              {
                icon: BarChart3,
                title: 'Organizer Studio',
                desc: 'Hosts create listings, adjust capacity, track bookings, and export attendee CSV files.'
              },
              {
                icon: HeartHandshake,
                title: 'Clear Cancellations',
                desc: 'Eligible bookings can be cancelled before start time with automated seat restoration.'
              }
            ].map((val) => {
              const Icon = val.icon;
              return (
                <Card key={val.title} className="p-6 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3F1FF] text-[#6D4AFF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-[#111827]">{val.title}</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">{val.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </SectionReveal>

      {/* Customer & Organizer Benefits */}
      <SectionReveal id="for-organizers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-8 space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
            <Ticket className="w-4 h-4" /> For Attendees
          </span>
          <h3 className="text-xl font-bold text-[#111827]">A calm, trustworthy booking flow</h3>
          <ul className="space-y-2.5 text-sm text-[#374151]">
            {[
              'Search upcoming experiences across 10 curated categories and multiple cities',
              'Bookmark events into a personal Wishlist and revisit Recently Viewed listings',
              'Apply promo codes in checkout and download clean PDF & QR passes',
              'Cancel eligible reservations before event start with transparent status tracking'
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-8 space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
            <Users className="w-4 h-4" /> For Event Organizers
          </span>
          <h3 className="text-xl font-bold text-[#111827]">Full operational visibility in one studio</h3>
          <ul className="space-y-2.5 text-sm text-[#374151]">
            {[
              'Publish rich event pages with uploaded banners, pricing tiers, and capacity rules',
              'Add seats anytime, launch coupon campaigns, and monitor Recharts revenue insights',
              'Export confirmed attendee rosters to CSV in a single click',
              'Validate QR passes directly inside Organizer Studio to stop duplicate entries'
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </SectionReveal>

      {/* FAQs + Action CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-10">
        <div className="max-w-3xl space-y-4">
          <h2 className="text-2xl font-bold text-[#111827]">Frequently Asked Questions</h2>
          <FaqAccordion items={ABOUT_FAQS} />
        </div>

        <Card className="p-8 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#111827]">Ready to explore live listings?</h3>
            <p className="text-sm text-[#64748B]">Browse upcoming events or send a note through our support page.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/events">
              <Button size="lg">Explore Events</Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" size="lg">Contact Support</Button>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', topic: 'Booking Support', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Inquiry logged in this demonstration session. Check Help Center or FAQs for immediate guidance.');
    setForm({ name: '', email: '', topic: 'Booking Support', message: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
      <div className="md:col-span-5 space-y-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Support &amp; Inquiries</p>
        <h1 className="text-3xl font-bold text-[#111827]">How can we help?</h1>
        <p className="text-sm text-[#64748B] leading-relaxed">
          Have a question about reservations, QR passes, pre-event cancellations, or hosting events on Eventify? Send a message using the form alongside.
        </p>

        <Card className="p-4 bg-[#F3F1FF]/60 border-[#6D4AFF]/20 space-y-2">
          <p className="text-xs font-semibold text-[#6D4AFF] inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" /> Demonstration Platform Notice
          </p>
          <p className="text-xs text-[#374151] leading-relaxed">
            This application runs as a full-stack technical assessment demonstration. No external commercial call center or unverified email address is published.
          </p>
        </Card>

        <div className="space-y-2.5 pt-2">
          <Link
            to="/help"
            className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E5E7EB] hover:border-[#6D4AFF] transition-colors text-sm font-medium text-[#111827]"
          >
            <span className="inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#6D4AFF]" /> Visit Help Center
            </span>
            <ArrowRight className="w-4 h-4 text-[#64748B]" />
          </Link>
          <Link
            to="/faq"
            className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E5E7EB] hover:border-[#6D4AFF] transition-colors text-sm font-medium text-[#111827]"
          >
            <span className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#6D4AFF]" /> Browse Common FAQs
            </span>
            <ArrowRight className="w-4 h-4 text-[#64748B]" />
          </Link>
        </div>
      </div>

      <Card className="md:col-span-7 p-6 sm:p-8 shadow-card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#111827] mb-1">Full Name</label>
              <input
                id="contact-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#111827] mb-1">Email</label>
              <input
                id="contact-email"
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-topic" className="block text-xs font-medium text-[#111827] mb-1">Topic</label>
            <select
              id="contact-topic"
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            >
              <option>Booking Support</option>
              <option>Cancellation &amp; Refunds</option>
              <option>Organizer Onboarding</option>
              <option>Digital Tickets &amp; QR Entry</option>
            </select>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[#111827] mb-1">Message</label>
            <textarea
              id="contact-message"
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us how we can assist..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <Button type="submit" className="w-full">Send Inquiry</Button>
        </form>
      </Card>
    </div>
  );
}
