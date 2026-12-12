import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoriesApi, eventsApi } from '../../api/services';
import { AdaptiveEventCollection } from '../../components/events/EventCard';
import { Badge, Button, Card, EmptyState, SectionReveal, Skeleton } from '../../components/ui/Primitives';
import { getCategoryVisual } from '../../utils/categoryIcons';

export function CategoriesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: featuredRes } = useQuery({
    queryKey: ['events', 'categories-featured'],
    queryFn: () => eventsApi.featured({ limit: 3 })
  });

  const categories = data?.data || [];
  const featured = featuredRes?.data || [];
  const popularCategories = [...categories]
    .sort((a, b) => (b.eventCount || 0) - (a.eventCount || 0))
    .slice(0, 4);

  return (
    <div className="space-y-16">
      {/* Editorial Category Header */}
      <section className="bg-gradient-to-br from-[#F3F1FF]/70 via-white to-[#F8FAFC] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#6D4AFF]/20 text-xs font-semibold text-[#6D4AFF] shadow-sm">
              <Layers className="w-3.5 h-3.5" /> Curated Topics
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-[-0.03em]">
              Explore by Category
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              From live acoustic concerts and AI builder summits to weekend food tastings and sunrise trails—find experiences organized by what excites you.
            </p>
          </div>
          <Link to="/events" className="shrink-0">
            <Button variant="outline">
              Browse Full Calendar <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Main Photography Category Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-72 w-full rounded-2xl" />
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
              const { Icon, image, tagline, tint } = getCategoryVisual(cat);
              const count = cat.eventCount ?? 0;
              return (
                <Link
                  key={cat._id}
                  to={`/events?category=${cat._id}`}
                  className="group block h-full rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/35"
                >
                  <Card className="overflow-hidden h-full hover:shadow-elevated hover:-translate-y-1 transition-all duration-200 flex flex-col">
                    <div className="relative aspect-[16/10] bg-[#F8FAFC] overflow-hidden">
                      <img
                        src={image}
                        alt={cat.name}
                        loading={idx < 6 ? 'eager' : 'lazy'}
                        className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-300"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#111827]/80 via-[#111827]/25 to-transparent"
                      />
                      <div className="absolute top-3.5 left-3.5">
                        <span
                          className="inline-flex w-10 h-10 rounded-xl items-center justify-center text-white shadow-sm ring-2 ring-white/25"
                          style={{ backgroundColor: tint }}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                      </div>
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                        <h2 className="text-lg font-bold leading-snug">{cat.name}</h2>
                        <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#111827] text-xs font-semibold shrink-0 shadow-sm">
                          {count} {count === 1 ? 'event' : 'events'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <p className="text-sm text-[#64748B] leading-relaxed">
                        {cat.description || tagline}
                      </p>
                      <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
                        <span className="text-xs font-semibold text-[#6D4AFF] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          Explore Events <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: tint }}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Most Active & Explore by Interest */}
      {popularCategories.length > 0 && (
        <SectionReveal className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Most Active</p>
                <h2 className="text-2xl font-bold text-[#111827] mt-1">Popular Categories Right Now</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {popularCategories.map((cat) => {
                  const { Icon, tint } = getCategoryVisual(cat);
                  return (
                    <Link key={cat._id} to={`/events?category=${cat._id}`} className="group">
                      <Card className="p-5 hover:border-[#6D4AFF] hover:shadow-card transition-all flex items-center gap-3.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform"
                          style={{ backgroundColor: tint }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#111827] group-hover:text-[#6D4AFF] truncate">
                            {cat.name}
                          </p>
                          <p className="text-xs text-[#64748B]">{cat.eventCount ?? 0} upcoming</p>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Card className="p-6 space-y-3 hover:shadow-card transition-shadow">
                <Badge tone="success">Zero Entry Fee</Badge>
                <h3 className="font-bold text-base text-[#111827]">Community Meetups &amp; Clinics</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Open-source talks, sunrise breathwork, indie game playtests, and product teardowns with free passes.
                </p>
                <Link to="/events?pricing=free" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  Browse Free Events <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>

              <Card className="p-6 space-y-3 hover:shadow-card transition-shadow">
                <Badge tone="primary">Weekend Plans</Badge>
                <h3 className="font-bold text-base text-[#111827]">Concerts, Comedy &amp; Gastronomy</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Unwind with Friday stand-up showcases, artisan food markets, and outdoor indie festivals.
                </p>
                <Link to="/events?weekend=true" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  See This Weekend <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>

              <Card className="p-6 space-y-3 hover:shadow-card transition-shadow">
                <Badge tone="warning">Skill Building</Badge>
                <h3 className="font-bold text-base text-[#111827]">Summits, Design &amp; Leadership</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  Level up at AI engineering summits, typography workshops, and founder roundtables.
                </p>
                <Link to="/events?sort=popular" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1 pt-1">
                  View Most Popular <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>
            </div>
          </div>
        </SectionReveal>
      )}

      {/* Featured Events Across Categories */}
      {featured.length > 0 && (
        <SectionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Highlights</p>
              <h2 className="text-2xl font-bold text-[#111827] mt-1">Featured Events Across Categories</h2>
            </div>
            <Link to="/featured" className="text-sm font-medium text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <AdaptiveEventCollection events={featured} defaultVariant="featured" />
        </SectionReveal>
      )}

      {/* Discover Something New CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <Card className="p-8 sm:p-10 bg-gradient-to-r from-[#F3F1FF]/60 to-[#F8FAFC] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Discover Something New
            </p>
            <h2 className="text-2xl font-bold text-[#111827]">
              Ready to explore every upcoming experience?
            </h2>
            <p className="text-sm text-[#64748B]">
              Combine cities, dates, and budget filters on our interactive search directory.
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
