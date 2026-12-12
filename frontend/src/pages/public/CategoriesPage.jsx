import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoriesApi, eventsApi } from '../../api/services';
import { EventCard, getResponsiveEventGridClass } from '../../components/events/EventCard';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui/Primitives';
import { getCategoryVisual } from '../../utils/categoryIcons';

export function CategoriesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: featuredRes } = useQuery({
    queryKey: ['events', 'featured', 'categories-page'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const categories = data?.data || [];
  const featured = featuredRes?.data || [];
  const popularCategories = [...categories]
    .sort((a, b) => (b.eventCount || 0) - (a.eventCount || 0))
    .slice(0, 4);

  return (
    <div className="space-y-14">
      {/* Header */}
      <section className="bg-gradient-to-b from-[#F8FAFC] to-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">
              Browse By Interest
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">Event Categories</h1>
            <p className="text-sm sm:text-base text-[#64748B]">
              Explore curated live experiences across music festivals, engineering summits, design studios, stand-up comedy, esports, food markets, and wellness.
            </p>
          </div>
        </div>
      </section>

      {/* Main Category Cards Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-64 w-full rounded-2xl" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No categories available"
            description="Categories will appear once configured by platform administrators."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat, idx) => {
              const { Icon, image, tagline } = getCategoryVisual(cat);
              const count = cat.eventCount ?? 0;
              return (
                <Link key={cat._id} to={`/events?category=${cat._id}`} className="group block h-full">
                  <Card className="overflow-hidden h-full hover:shadow-card hover:-translate-y-0.5 transition-all flex flex-col">
                    <div className="relative aspect-[16/9] bg-[#F8FAFC] overflow-hidden">
                      <img
                        src={image}
                        alt={cat.name}
                        loading={idx < 6 ? 'eager' : 'lazy'}
                        className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#111827]/75 via-[#111827]/25 to-transparent"
                      />
                      <div className="absolute top-3 left-3">
                        <span
                          className="inline-flex w-10 h-10 rounded-xl items-center justify-center text-white shadow-sm"
                          style={{ backgroundColor: cat.color || '#6D4AFF' }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                        <h2 className="text-lg font-bold leading-snug">{cat.name}</h2>
                        <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#111827] text-xs font-semibold shrink-0">
                          {count} {count === 1 ? 'event' : 'events'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <p className="text-sm text-[#64748B] leading-relaxed">
                        {cat.description || tagline}
                      </p>
                      <span className="text-xs font-semibold text-[#6D4AFF] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Explore Events <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Popular Categories + Events By Interest */}
      {popularCategories.length > 0 && (
        <section className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Most Active</p>
                <h2 className="text-2xl font-bold text-[#111827] mt-1">Popular Categories Right Now</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {popularCategories.map((cat) => {
                  const { Icon } = getCategoryVisual(cat);
                  return (
                    <Link key={cat._id} to={`/events?category=${cat._id}`}>
                      <Card className="p-5 hover:border-[#6D4AFF] hover:shadow-soft transition-all flex items-center gap-3.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color || '#6D4AFF' }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#111827] truncate">{cat.name}</p>
                          <p className="text-xs text-[#64748B]">{cat.eventCount ?? 0} upcoming</p>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="p-6 space-y-2.5">
                <Badge tone="success">Free Access</Badge>
                <h3 className="font-bold text-base text-[#111827]">Community Meetups &amp; Clinics</h3>
                <p className="text-sm text-[#64748B]">
                  Open-source talks, sunrise yoga, indie game playtests, and product teardowns with zero ticket cost.
                </p>
                <Link to="/events?pricing=free" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  Browse Free Events <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>

              <Card className="p-6 space-y-2.5">
                <Badge tone="primary">Weekend Picks</Badge>
                <h3 className="font-bold text-base text-[#111827]">Concerts, Comedy &amp; Food</h3>
                <p className="text-sm text-[#64748B]">
                  Unwind with Friday stand-up showcases, Saturday coffee markets, and Sunday outdoor festivals.
                </p>
                <Link to="/events?weekend=true" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  See This Weekend <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>

              <Card className="p-6 space-y-2.5">
                <Badge tone="warning">Skill Growth</Badge>
                <h3 className="font-bold text-base text-[#111827]">Summits, Design &amp; Business</h3>
                <p className="text-sm text-[#64748B]">
                  Level up at AI engineering summits, typography labs, and B2B founder roundtables.
                </p>
                <Link to="/events?sort=popular" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  View Most Popular <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>
            </div>
          </div>
        </section>
      )}

      {/* Featured Events Across Categories */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Highlights</p>
              <h2 className="text-2xl font-bold text-[#111827] mt-1">Featured Events Across Categories</h2>
            </div>
            <Link to="/featured" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className={getResponsiveEventGridClass(featured.length)}>
            {featured.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Discover Something New CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <Card className="p-8 sm:p-10 bg-[#F8FAFC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Discover Something New
            </p>
            <h2 className="text-2xl font-bold text-[#111827]">
              Ready to explore every upcoming experience?
            </h2>
            <p className="text-sm text-[#64748B]">
              Combine cities, dates, and price filters on our full directory page.
            </p>
          </div>
          <Link to="/events">
            <Button size="lg">
              <Compass className="w-4 h-4" />
              Explore All Events
            </Button>
          </Link>
        </Card>
      </section>
    </div>
  );
}
