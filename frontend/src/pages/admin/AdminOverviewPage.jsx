import { useQuery } from '@tanstack/react-query';
import { BarChart3, Calendar, DollarSign, RefreshCw, Ticket, TrendingUp, Users, UserCheck, XCircle } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { adminApi } from '../../api/services';
import { Card, EmptyState, Skeleton, StatCard } from '../../components/ui/Primitives';
import { formatMoney } from '../../utils/formatters';

function shortCode(code) {
  if (!code) return '';
  return code.replace(/^EVT-/, '').slice(0, 14);
}

export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminApi.overview()
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const { kpis = {}, monthlyRevenue = [], popularEvents = [] } = data?.data || {};
  const hasEventBookings = popularEvents.some((ev) => (ev.bookingCount || 0) > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Platform Administration Overview</h1>
        <p className="text-sm text-[#64748B]">
          Global KPIs across users, organizers, bookings, gross revenue, and refunds.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={kpis.totalUsers || 0} icon={Users} />
        <StatCard label="Organizers" value={kpis.totalOrganizers || 0} icon={UserCheck} accent="#8B5CF6" />
        <StatCard label="Total Events" value={kpis.totalEvents || 0} icon={Calendar} accent="#2563EB" />
        <StatCard label="Total Bookings" value={kpis.totalBookings || 0} icon={Ticket} accent="#16A34A" />
        <StatCard label="Confirmed Tickets" value={kpis.confirmedTickets || 0} icon={Ticket} accent="#16A34A" />
        <StatCard label="Cancelled Bookings" value={kpis.cancelledBookings || 0} icon={XCircle} accent="#DC2626" />
        <StatCard label="Gross Booking Value" value={formatMoney(kpis.grossBookingValue || 0)} icon={DollarSign} />
        <StatCard label="Total Refunds" value={formatMoney(kpis.totalRefunds || 0)} icon={RefreshCw} accent="#F59E0B" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Monthly Revenue</h2>
          {monthlyRevenue.length === 0 ? (
            <EmptyState
              embedded
              icon={TrendingUp}
              title="No confirmed revenue yet"
              description="Monthly revenue populates after confirmed payments."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip formatter={(val) => formatMoney(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#6D4AFF"
                    fill="#6D4AFF"
                    fillOpacity={0.14}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Popular Events (Tickets Booked)</h2>
          {!hasEventBookings ? (
            <EmptyState
              embedded
              icon={BarChart3}
              title="No ticket bookings recorded yet"
              description="Popular event rankings will appear once customers book tickets."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={popularEvents.slice(0, 6)} margin={{ top: 8, right: 20, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="eventCode"
                    interval="preserveStartEnd"
                    padding={{ left: 10, right: 10 }}
                    tickFormatter={shortCode}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.title || _label}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="bookingCount"
                    name="Tickets Booked"
                    fill="#6D4AFF"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
