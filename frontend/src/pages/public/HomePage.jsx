import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin, Search, ShieldCheck, Sparkles, Ticket, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoriesApi, eventsApi } from '../../api/services';
import { EventCard } from '../../components/events/EventCard';
import { Button, Card, EmptyState, Skeleton } from '../../components/ui/Primitives';

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState('');
  const navigate = useNavigate();

  const { data: featuredRes, isLoading: loadingFeatured } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const { data: trendingRes, isLoading: loadingTrending } = useQuery({
    queryKey: ['events', 'trending'],
    queryFn: () => eventsApi.trending({ limit: 6 })
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate(`/events?${params.toString()}`);
  };

  const featured = featuredRes?.data || [];
  const trending = trendingRes?.data || [];
  const categories = categoriesRes?.data || [];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl mx-auto text-center space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E5E7EB] shadow-sm text-xs font-medium text-[#6D4AFF]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Trusted live event ticketing with instant QR passes</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#111827] leading-[1.1]">
              Discover unforgettable live events near you
            </h1>

            <p className="text-base sm:text-lg text-[#64748B] max-w-2xl mx-auto">
              From flagship technology summits and intimate concerts to hands-on design workshops—book verified seats in seconds.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white border border-[#E5E7EB] rounded-2xl p-2 shadow-card flex flex-col sm:flex-row gap-2"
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

              <div className="sm:w-52 flex items-center gap-2.5 px-3 py-2 sm:border-l border-[#E5E7EB]">
                <MapPin className="w-4 h-4 text-[#64748B] shrink-0" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. Mumbai)"
                  aria-label="City"
                  className="w-full text-sm text-[#111827] placeholder-[#64748B] focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" className="sm:px-7">
                Search Events
              </Button>
            </form>

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {categories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/events?category=${cat._id}`}
                    className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white hover:bg-[#6D4AFF]/5 text-[#64748B] hover:text-[#6D4AFF] border border-[#E5E7EB] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Curated Picks</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">Featured Events</h2>
          </div>
          <Link
            to="/featured"
            className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingFeatured ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-80 w-full" />
            ))}
          </div>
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Value Props Strip */}
      <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#6D4AFF]/10 text-[#6D4AFF] flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-[#111827]">Real-Time Atomic Inventory</h3>
            <p className="text-sm text-[#64748B]">
              Concurrent seat reservation locks prevent overselling and guarantee every confirmed ticket.
            </p>
          </Card>

          <Card className="p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-[#111827]">Verified Razorpay Checkout</h3>
            <p className="text-sm text-[#64748B]">
              Server-signed payment verification and transparent refund lifecycle protection.
            </p>
          </Card>

          <Card className="p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6] flex items-center justify-center">
              <Ticket className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-[#111827]">Cryptographic QR &amp; PDF Passes</h3>
            <p className="text-sm text-[#64748B]">
              Download instant PDF passes with HMAC-signed QR codes for rapid venue check-in.
            </p>
          </Card>
        </div>
      </section>

      {/* Trending Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Popular Now</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827] mt-1">Trending Experiences</h2>
          </div>
          <Link
            to="/trending"
            className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1"
          >
            See trending <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingTrending ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-80 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trending.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Organizer CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="rounded-3xl bg-[#111827] text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
              For Event Organizers
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Host your next summit, concert, or workshop on Eventify
            </h2>
            <p className="text-sm text-[#CBD5E1]">
              Manage ticket inventory, track live revenue analytics, verify attendee QR passes, and export attendee lists effortlessly.
            </p>
          </div>
          <Link to="/dashboard/profile">
            <Button size="lg" className="bg-[#6D4AFF] hover:bg-[#5B38F2] shrink-0">
              Apply as Organizer
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
