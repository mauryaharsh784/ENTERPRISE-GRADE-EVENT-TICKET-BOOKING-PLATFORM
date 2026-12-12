import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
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
import { EventCard, getResponsiveEventGridClass } from '../../components/events/EventCard';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import { Badge, Button, Card, EmptyState, EventCardSkeletonGrid } from '../../components/ui/Primitives';
import { getCategoryVisual } from '../../utils/categoryIcons';
import { formatCurrency, formatDateOnly } from '../../utils/formatters';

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
    queryFn: () => eventsApi.search({ sort: 'date_asc', limit: 3 })
  });

  const events = data?.data || [];
  const categories = categoriesRes?.data || [];
  const upcomingExtra = upcomingRes?.data || [];

  const spotlight = events[0];
  const filteredFeatured = selectedCat
    ? events.filter((ev) => ev.category?._id === selectedCat)
    : events;
  const editorsPicks = events.slice(1, 4);

  return (
    <div className="space-y-14">
      {/* Editorial Hero */}
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> Editor Spotlight
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">Featured Events</h1>
            <p className="text-sm sm:text-base text-[#64748B]">
              Handpicked conferences, live music showcases, arts festivals, and interactive workshops across India.
            </p>
          </div>

          {/* Spotlight Card */}
          {spotlight && (
            <Card className="overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-card">
              <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-[#F8FAFC] overflow-hidden">
                <img
                  src={spotlight.bannerUrl}
                  alt={spotlight.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="primary">Spotlight Pick</Badge>
                    {spotlight.category?.name && <Badge>{spotlight.category.name}</Badge>}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
                    {spotlight.title}
                  </h2>
                  <p className="text-sm text-[#64748B] line-clamp-3 leading-relaxed">
                    {spotlight.description}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#6D4AFF]" />
                      {formatDateOnly(spotlight.startDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#6D4AFF]" />
                      {spotlight.venueName}, {spotlight.city}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Ticket Price</p>
                    <p className="text-xl font-bold text-[#111827]">
                      {formatCurrency(spotlight.ticketPrice, spotlight.currency)}
                    </p>
                  </div>
                  <Link to={`/events/${spotlight._id}`}>
                    <Button size="lg">
                      Book Seats <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>
      </section>

      {/* Featured Collection Filtered by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Full Collection</p>
            <h2 className="text-2xl font-bold text-[#111827] mt-1">Featured Events by Category</h2>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCat('')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  !selectedCat
                    ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                    : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                }`}
              >
                All Featured
              </button>
              {categories
                .filter((cat) => events.some((ev) => ev.category?._id === cat._id))
                .map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setSelectedCat(cat._id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selectedCat === cat._id
                        ? 'bg-[#6D4AFF] text-white border-[#6D4AFF]'
                        : 'bg-white text-[#64748B] border-[#E5E7EB] hover:text-[#111827]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
            </div>
          )}
        </div>

        {isLoading ? (
          <EventCardSkeletonGrid count={3} />
        ) : filteredFeatured.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No featured events in this category"
            description="Select another category or view all upcoming events."
            action={<Button variant="outline" onClick={() => setSelectedCat('')}>Show All Featured</Button>}
          />
        ) : (
          <div className={getResponsiveEventGridClass(filteredFeatured.length)}>
            {filteredFeatured.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        )}
      </section>

      {/* Editor's Picks */}
      {editorsPicks.length > 0 && (
        <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Editorial Notes</p>
              <h2 className="text-2xl font-bold text-[#111827] mt-1">Editor&apos;s Picks</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {editorsPicks.map((ev) => (
                <Card key={ev._id} className="p-6 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <Badge tone="primary">{ev.category?.name || 'Featured'}</Badge>
                    <h3 className="font-bold text-lg text-[#111827]">{ev.title}</h3>
                    <p className="text-sm text-[#64748B] line-clamp-3">{ev.description}</p>
                  </div>
                  <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
                    <span className="text-xs text-[#64748B]">{ev.city}</span>
                    <Link to={`/events/${ev._id}`} className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
                      View Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Experiences + Explore All CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 space-y-8">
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
            <div className={getResponsiveEventGridClass(upcomingExtra.length)}>
              {upcomingExtra.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>
          </div>
        )}

        <Card className="p-8 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#111827]">Looking for events in a specific city?</h3>
            <p className="text-sm text-[#64748B]">Browse our complete searchable directory across 10+ cities.</p>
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
    queryFn: () => eventsApi.search({ sort: 'popular', limit: 3 })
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

  const nextWeekCutoff = Date.now() + 10 * 24 * 60 * 60 * 1000;
  const thisWeekEvents = events.filter((ev) => new Date(ev.startDate).getTime() <= nextWeekCutoff).slice(0, 3);

  const demandBadge = (ev) => (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#111827] text-[11px] font-semibold shadow-sm">
      <TrendingUp className="w-3 h-3 text-[#6D4AFF]" />
      {ev.bookingCount > 0 ? `${ev.bookingCount} booked` : 'Popular pick'}
    </span>
  );

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" /> High Interest
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">Trending Events</h1>
          <p className="text-sm sm:text-base text-[#64748B] max-w-2xl">
            Ranked by real booking activity and trending organizer highlights—updated live from confirmed platform reservations.
          </p>
        </div>
      </section>

      {/* Trending Now Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-[#111827]">Trending Now</h2>
          <Link to="/events?sort=popular" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
            Sort all by popularity <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <EventCardSkeletonGrid count={3} />
        ) : events.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="No trending events"
            description="Browse all events in Explore."
            action={<Link to="/events"><Button variant="outline">Explore Events</Button></Link>}
          />
        ) : (
          <div className={getResponsiveEventGridClass(events.length)}>
            {events.map((ev) => (
              <EventCard key={ev._id} event={ev} badgeExtra={demandBadge(ev)} />
            ))}
          </div>
        )}
      </section>

      {/* Popular This Week + Most Booked */}
      {(thisWeekEvents.length > 0 || mostBooked.length > 0) && (
        <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {thisWeekEvents.length > 0 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Coming Up Fast</p>
                  <h2 className="text-2xl font-bold text-[#111827] mt-1">Popular Upcoming This Week</h2>
                </div>
                <div className={getResponsiveEventGridClass(thisWeekEvents.length)}>
                  {thisWeekEvents.map((ev) => (
                    <EventCard key={ev._id} event={ev} badgeExtra={demandBadge(ev)} />
                  ))}
                </div>
              </div>
            )}

            {mostBooked.length > 0 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Top Demand</p>
                  <h2 className="text-2xl font-bold text-[#111827] mt-1">Most Booked Experiences</h2>
                </div>
                <div className={getResponsiveEventGridClass(mostBooked.length)}>
                  {mostBooked.map((ev) => (
                    <EventCard key={ev._id} event={ev} badgeExtra={demandBadge(ev)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Trending Categories & Explore By City */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base text-[#111827]">Trending Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.slice(0, 8).map((cat) => {
              const { Icon } = getCategoryVisual(cat);
              return (
                <Link
                  key={cat._id}
                  to={`/events?category=${cat._id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#6D4AFF]/10 text-xs font-medium text-[#111827] hover:text-[#6D4AFF] border border-[#E5E7EB]"
                >
                  <Icon className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  <span>{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-bold text-base text-[#111827]">Explore By City</h3>
          <div className="flex flex-wrap gap-2">
            {(topCities.length > 0 ? topCities : [{ city: 'Bengaluru' }, { city: 'Mumbai' }, { city: 'New Delhi' }, { city: 'Hyderabad' }, { city: 'Pune' }]).map((item) => (
              <Link
                key={item.city}
                to={`/events?city=${encodeURIComponent(item.city)}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#6D4AFF]/10 text-xs font-medium text-[#111827] hover:text-[#6D4AFF] border border-[#E5E7EB]"
              >
                <MapPin className="w-3.5 h-3.5 text-[#6D4AFF]" />
                <span>{item.city}</span>
              </Link>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}

const ABOUT_FAQS = [
  {
    q: 'Is my seat guaranteed once my payment finishes?',
    a: 'Yes. Eventify reserves your seats before checkout and confirms them automatically after payment verification.'
  },
  {
    q: 'How can I host my own event on Eventify?',
    a: 'Sign up as a customer and submit an organizer application in your Profile page. Once reviewed and approved by platform administrators, you unlock the full Organizer Studio.'
  },
  {
    q: 'What if I lose internet connection before saving my ticket?',
    a: 'Every confirmed booking stays saved in your account under My Bookings and Digital Tickets, where you can reopen the QR pass or download a fresh PDF anytime.'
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
      {/* 1 & 2. Hero + Photography */}
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6D4AFF]/10 text-[#6D4AFF] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> About Eventify
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] leading-[1.12]">
              Connecting audiences and organizers through reliable live experiences
            </h1>
            <p className="text-base text-[#64748B] leading-relaxed">
              Eventify makes discovering concerts, workshops, tech summits, and cultural festivals effortless—while giving organizers dependable ticketing, instant QR check-in, and clear insights.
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
            <div className="rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-card aspect-[16/10] bg-[#F8FAFC]">
              <img
                src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80"
                alt="Attendees networking and learning at a live summit"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 11. Live Platform Stats Backed By Real DB Counts */}
      {stats && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]/70">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.upcomingEvents}</p>
              <p className="text-sm font-medium text-[#111827]">Live Upcoming Events</p>
              <p className="text-xs text-[#64748B]">Verified published listings open for booking</p>
            </Card>
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]/70">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.activeCategories}</p>
              <p className="text-sm font-medium text-[#111827]">Curated Categories</p>
              <p className="text-xs text-[#64748B]">From music &amp; comedy to AI &amp; wellness</p>
            </Card>
            <Card className="p-6 text-center space-y-1 bg-[#F8FAFC]/70">
              <p className="text-3xl font-extrabold text-[#6D4AFF]">{stats.citiesCount}</p>
              <p className="text-sm font-medium text-[#111827]">Active Cities</p>
              <p className="text-xs text-[#64748B]">Hosted across major cultural &amp; tech hubs</p>
            </Card>
          </div>
        </section>
      )}

      {/* 3, 4, 5. Our Story, Mission & Vision (Alternating Image + Text) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[4/3] bg-[#F8FAFC]">
          <img
            src="https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80"
            alt="Event audience gathered in a sunlit conference hall"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Our Story</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
              Designed to make live event booking clear, fair, and dependable
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              Too many ticketing experiences suffer from confusing fees, oversold capacity during popular launches, and messy gate check-ins. Eventify was built to solve those everyday frustrations for both guests and creators.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Card className="p-5 space-y-2">
              <h3 className="font-bold text-base text-[#111827]">Our Mission</h3>
              <p className="text-sm text-[#64748B]">
                Give every attendee transparent availability, instant digital tickets, and worry-free cancellations—while equipping organizers with clean management tools.
              </p>
            </Card>
            <Card className="p-5 space-y-2">
              <h3 className="font-bold text-base text-[#111827]">Our Vision</h3>
              <p className="text-sm text-[#64748B]">
                Become the most trusted city-by-city hub for discovering authentic concerts, community meetups, creative studios, and flagship summits.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* 6, 7, 8, 9, 10. What Makes Us Different + How It Works + Security + QR + Organizer/Admin */}
      <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
                What Makes Eventify Different
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
                Safe checkout, real seat holds, and instant QR passes
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card className="p-5 space-y-2">
                  <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
                  <h3 className="font-semibold text-sm text-[#111827]">Protected Seat Reservations</h3>
                  <p className="text-xs text-[#64748B]">
                    Seats are locked in real time during checkout and returned automatically if a payment is cancelled or incomplete.
                  </p>
                </Card>
                <Card className="p-5 space-y-2">
                  <QrCode className="w-5 h-5 text-[#6D4AFF]" />
                  <h3 className="font-semibold text-sm text-[#111827]">Digital QR &amp; PDF Tickets</h3>
                  <p className="text-xs text-[#64748B]">
                    Download ready-to-scan PDF passes right after confirmation. Gate scanning verifies each ticket once to keep entry smooth.
                  </p>
                </Card>
                <Card className="p-5 space-y-2">
                  <BarChart3 className="w-5 h-5 text-[#6D4AFF]" />
                  <h3 className="font-semibold text-sm text-[#111827]">Organizer Studio</h3>
                  <p className="text-xs text-[#64748B]">
                    Manage event listings, add capacity, create discount codes, export guest lists, and track revenue charts in one place.
                  </p>
                </Card>
                <Card className="p-5 space-y-2">
                  <Users className="w-5 h-5 text-[#6D4AFF]" />
                  <h3 className="font-semibold text-sm text-[#111827]">Platform Governance</h3>
                  <p className="text-xs text-[#64748B]">
                    Verified organizer onboarding, category curation, refund oversight, and clear administrative monitoring keep events trustworthy.
                  </p>
                </Card>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-soft aspect-[4/3] bg-white">
              <img
                src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80"
                alt="Vibrant outdoor festival crowd at dusk"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 12, 13, 14. Core Values + Benefits for Customers & Organizers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: CheckCircle2, title: 'Transparency First', desc: 'Clear ticket prices, honest availability counts, and straightforward refund statuses.' },
            { icon: HeartHandshake, title: 'Guest Respect', desc: 'Self-service cancellations before event start and privacy-focused digital tickets.' },
            { icon: CalendarDays, title: 'Built for Every Format', desc: 'From free neighborhood meetups to multi-day ticketed conferences.' }
          ].map((val) => {
            const Icon = val.icon;
            return (
              <Card key={val.title} className="p-6 space-y-2.5">
                <Icon className="w-6 h-6 text-[#6D4AFF]" />
                <h3 className="font-bold text-base text-[#111827]">{val.title}</h3>
                <p className="text-sm text-[#64748B]">{val.desc}</p>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-7 space-y-4">
            <Badge tone="primary">For Attendees</Badge>
            <h3 className="text-xl font-bold text-[#111827]">Why guests love booking on Eventify</h3>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li className="flex items-start gap-2"><Ticket className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" /> Instant QR passes &amp; printable PDFs stored safely in your account.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Save favorites to your Wishlist and revisit recently explored events.</li>
              <li className="flex items-start gap-2"><ShieldCheck className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" /> Reliable Razorpay checkout and easy cancellation before event start.</li>
            </ul>
          </Card>

          <Card className="p-7 space-y-4">
            <Badge tone="success">For Organizers</Badge>
            <h3 className="text-xl font-bold text-[#111827]">Why creators host with Eventify</h3>
            <ul className="space-y-2.5 text-sm text-[#64748B]">
              <li className="flex items-start gap-2"><BarChart3 className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" /> Visual dashboards tracking ticket sales, capacity, and revenue trends.</li>
              <li className="flex items-start gap-2"><QrCode className="w-4 h-4 text-[#6D4AFF] shrink-0 mt-0.5" /> Built-in QR ticket verification and one-click attendee CSV exports.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" /> Custom promo codes and strict event ownership controls.</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* 15, 16, 17. FAQ + Contact & Explore CTAs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-10">
        <div className="max-w-3xl space-y-4">
          <h2 className="text-2xl font-bold text-[#111827]">Frequently Asked Questions</h2>
          <FaqAccordion items={ABOUT_FAQS} />
        </div>

        <Card className="p-8 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[#111827]">Ready to discover your next event?</h3>
            <p className="text-sm text-[#64748B]">Browse live listings or talk to our team anytime.</p>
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
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Support message received. Our team will respond within 24 hours.');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 gap-10">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Contact Us</p>
        <h1 className="text-3xl font-bold text-[#111827]">We are here to help</h1>
        <p className="text-sm text-[#64748B]">
          Questions about ticket bookings, organizer onboarding, or enterprise partnerships? Reach out anytime.
        </p>
        <div className="space-y-3 pt-4 text-sm text-[#111827]">
          <p className="flex items-center gap-2.5"><Mail className="w-4 h-4 text-[#6D4AFF]" /> support@eventify.com</p>
          <p className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-[#6D4AFF]" /> +91 80 4567 8900</p>
          <p className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-[#6D4AFF]" /> Bengaluru, India</p>
        </div>
        <div className="pt-4 flex flex-wrap gap-3">
          <Link to="/help" className="text-xs font-semibold text-[#6D4AFF] hover:underline">
            Visit Help Center
          </Link>
          <span className="text-[#CBD5E1]">•</span>
          <Link to="/faq" className="text-xs font-semibold text-[#6D4AFF] hover:underline">
            Read FAQs
          </Link>
        </div>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-medium text-[#111827] mb-1">Full Name</label>
            <input
              id="contact-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-xs font-medium text-[#111827] mb-1">Message</label>
            <textarea
              id="contact-message"
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/20"
            />
          </div>
          <Button type="submit" className="w-full">Send Message</Button>
        </form>
      </Card>
    </div>
  );
}
