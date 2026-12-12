import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bell, Calendar, Heart, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingsApi, notificationsApi, ticketsApi, wishlistApi } from '../../api/services';
import { Badge, Card, EmptyState, Skeleton, StatCard, statusBadgeTone } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { formatDateOnly, formatMoney } from '../../utils/formatters';

export function CustomerOverviewPage() {
  const { user } = useAuth();

  const { data: bookingsRes, isLoading } = useQuery({
    queryKey: ['bookings', 'me', { limit: 5 }],
    queryFn: () => bookingsApi.mine({ limit: 5 })
  });
  const { data: ticketsRes } = useQuery({
    queryKey: ['tickets', 'me'],
    queryFn: () => ticketsApi.mine()
  });
  const { data: wishlistRes } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list()
  });
  const { data: notifRes } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.list({ limit: 5 })
  });

  const bookings = bookingsRes?.data || [];
  const tickets = ticketsRes?.data || [];
  const wishlist = wishlistRes?.data || [];
  const unreadCount = notifRes?.data?.unreadCount || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Welcome back, {user?.name}</h1>
        <p className="text-sm text-[#64748B] mt-1">
          Manage your event bookings, digital QR passes, and saved events.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Bookings" value={bookingsRes?.meta?.total || bookings.length} icon={Calendar} />
        <StatCard label="Digital Passes" value={tickets.length} icon={Ticket} accent="#16A34A" />
        <StatCard label="Saved Events" value={wishlist.length} icon={Heart} accent="#DC2626" />
        <StatCard label="Unread Alerts" value={unreadCount} icon={Bell} accent="#F59E0B" />
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#111827]">Recent Bookings</h2>
          <Link to="/dashboard/bookings" className="text-xs font-semibold text-[#6D4AFF] hover:underline inline-flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : bookings.length === 0 ? (
          <EmptyState
            embedded
            icon={Ticket}
            title="No bookings yet"
            description="Discover upcoming concerts, tech summits, and workshops to book your first ticket."
            action={<Link to="/events" className="text-sm font-semibold text-[#6D4AFF] hover:underline">Explore Events</Link>}
          />
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {bookings.map((b) => (
              <div key={b._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <Link to={`/dashboard/bookings/${b._id}`} className="font-semibold text-sm text-[#111827] hover:text-[#6D4AFF]">
                    {b.event?.title || 'Event'}
                  </Link>
                  <p className="text-xs text-[#64748B]">
                    {b.bookingReference} • {b.quantity} ticket(s) • {formatDateOnly(b.event?.startDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#111827]">
                    {formatMoney(b.totalAmount)}
                  </span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
