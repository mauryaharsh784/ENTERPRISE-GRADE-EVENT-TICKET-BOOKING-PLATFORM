import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoriesApi } from '../../api/services';
import { Card, EmptyState, Skeleton } from '../../components/ui/Primitives';

export function CategoriesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const categories = data?.data || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D4AFF]">Browse By Interest</p>
        <h1 className="text-3xl font-bold text-[#111827] mt-1">Event Categories</h1>
        <p className="text-sm text-[#64748B] mt-2">
          Explore curated experiences across live music, technology summits, hands-on workshops, and sports.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-36 w-full" />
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
          {categories.map((cat) => (
            <Link key={cat._id} to={`/events?category=${cat._id}`} className="group">
              <Card className="p-6 h-full hover:shadow-card transition-all flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span
                    className="inline-flex w-10 h-10 rounded-xl items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: cat.color || '#6D4AFF' }}
                  >
                    {cat.name.slice(0, 2).toUpperCase()}
                  </span>
                  <h2 className="text-lg font-semibold text-[#111827] group-hover:text-[#6D4AFF] transition-colors">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-[#64748B]">
                    {cat.description || 'Discover upcoming events in this category.'}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#6D4AFF] inline-flex items-center gap-1">
                  Explore events <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
