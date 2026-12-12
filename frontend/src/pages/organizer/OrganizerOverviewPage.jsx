import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Calendar, DollarSign, Plus, Tag, Ticket, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
import { toast } from 'sonner';
import { organizerApi } from '../../api/services';
import { Button, Card, EmptyState, Skeleton, StatCard } from '../../components/ui/Primitives';
import { formatMoney, getApiErrorMessage } from '../../utils/formatters';

function shortCode(code) {
  if (!code) return '';
  return code.replace(/^EVT-/, '').slice(0, 14);
}

export function OrganizerOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['organizer', 'overview'],
    queryFn: () => organizerApi.overview()
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const overview = data?.data || { kpis: {}, bookingTrends: [], eventPerformance: [] };
  const { kpis, bookingTrends, eventPerformance } = overview;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Organizer Overview</h1>
          <p className="text-sm text-[#64748B]">Real-time ticket sales, seat inventory, and revenue trends.</p>
        </div>
        <Link to="/organizer/events/new">
          <Button>
            <Plus className="w-4 h-4" /> Create Event
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Events" value={kpis.totalEvents || 0} hint={`${kpis.upcomingEvents || 0} upcoming`} icon={Calendar} />
        <StatCard label="Tickets Sold" value={kpis.totalTicketsSold || 0} icon={Ticket} accent="#16A34A" />
        <StatCard label="Available Seats" value={kpis.availableTickets || 0} icon={TrendingUp} accent="#F59E0B" />
        <StatCard label="Gross Revenue" value={formatMoney(kpis.totalRevenue || 0)} icon={DollarSign} accent="#6D4AFF" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Booking &amp; Revenue Trend</h2>
          {bookingTrends.length === 0 ? (
            <EmptyState
              embedded
              icon={TrendingUp}
              title="No trend data yet"
              description="Booking trends will appear once tickets are booked."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={bookingTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip formatter={(val, name) => (name === 'Revenue' ? formatMoney(val) : val)} />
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
          <h2 className="text-base font-semibold text-[#111827]">Capacity &amp; Seats Sold by Event</h2>
          {eventPerformance.length === 0 ? (
            <EmptyState
              embedded
              icon={BarChart3}
              title="No events created yet"
              description="Create your first event to track seat sales."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventPerformance.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="eventCode"
                    interval="preserveStartEnd"
                    tickFormatter={shortCode}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    labelFormatter={(_label, payload) => payload?.[0]?.payload?.title || _label}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="sold"
                    stackId="capacity"
                    name="Seats Sold"
                    fill="#6D4AFF"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="available"
                    stackId="capacity"
                    name="Remaining Capacity"
                    fill="#CBD5E1"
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

export function OrganizerAnalyticsPage() {
  const queryClient = useQueryClient();
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 0,
    validUntil: ''
  });

  const { data: overviewRes, isLoading } = useQuery({
    queryKey: ['organizer', 'overview'],
    queryFn: () => organizerApi.overview()
  });

  const { data: couponsRes } = useQuery({
    queryKey: ['organizer', 'coupons'],
    queryFn: () => organizerApi.coupons()
  });

  const couponMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return organizerApi.createCoupon(couponForm);
    },
    onSuccess: () => {
      toast.success('Promo code created');
      setCouponForm({ code: '', discountType: 'PERCENTAGE', discountValue: 10, minOrderAmount: 0, validUntil: '' });
      queryClient.invalidateQueries({ queryKey: ['organizer', 'coupons'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const { eventPerformance = [], bookingTrends = [] } = overviewRes?.data || {};
  const coupons = couponsRes?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Revenue Analytics &amp; Promo Codes</h1>
        <p className="text-sm text-[#64748B]">Track performance per event and manage promotional discounts.</p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111827]">Tickets &amp; Revenue Timeline</h2>
        {bookingTrends.length === 0 ? (
          <EmptyState
            embedded
            icon={BarChart3}
            title="No booking timeline yet"
            description="Charts populate as bookings arrive."
          />
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val, name) => (name === 'Revenue' ? formatMoney(val) : val)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Revenue" fill="#6D4AFF" radius={[6, 6, 0, 0]} />
                <Bar dataKey="tickets" name="Tickets" fill="#16A34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#6D4AFF]" /> Create Promo Code
          </h2>
          <form onSubmit={(e) => couponMutation.mutate(e)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Code (e.g. EARLY20)"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <select
                value={couponForm.discountType}
                onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (INR)</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <input
                required
                type="number"
                min="1"
                placeholder="Value"
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <input
                type="number"
                min="0"
                placeholder="Min Order"
                value={couponForm.minOrderAmount}
                onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <input
                required
                type="date"
                value={couponForm.validUntil}
                onChange={(e) => setCouponForm({ ...couponForm, validUntil: e.target.value })}
                className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <Button type="submit" loading={couponMutation.isPending}>Create Promo Code</Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827]">Active Promo Codes ({coupons.length})</h2>
          {coupons.length === 0 ? (
            <p className="text-sm text-[#64748B]">No promo codes created yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {coupons.map((c) => (
                <div key={c._id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-mono font-semibold text-[#111827]">{c.code}</p>
                    <p className="text-xs text-[#64748B]">
                      {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% off` : formatMoney(c.discountValue)} • Used {c.usedCount}x
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#111827]">Capacity Utilization</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Sold</th>
                <th className="py-2 pr-4">Available</th>
                <th className="py-2 pr-4">Capacity</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {eventPerformance.map((ev) => (
                <tr key={ev._id}>
                  <td className="py-2.5 pr-4 font-medium">{ev.title}</td>
                  <td className="py-2.5 pr-4">{ev.sold}</td>
                  <td className="py-2.5 pr-4">{ev.available}</td>
                  <td className="py-2.5 pr-4">{ev.capacity}</td>
                  <td className="py-2.5">{ev.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
