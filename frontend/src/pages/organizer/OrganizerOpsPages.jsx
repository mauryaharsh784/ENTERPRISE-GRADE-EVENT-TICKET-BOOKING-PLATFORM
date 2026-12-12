import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { organizerApi } from '../../api/services';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Pagination,
  statusBadgeTone,
  TableSkeleton
} from '../../components/ui/Primitives';
import { formatDateOnly, formatMoney, triggerBlobDownload } from '../../utils/formatters';
import { CustomerProfilePage } from '../customer/CustomerAccountPages';

export function OrganizerBookingsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['organizer', 'bookings', page],
    queryFn: () => organizerApi.bookings({ page, limit: 15 })
  });

  const bookings = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Event Bookings</h1>
        <p className="text-sm text-[#64748B]">Monitor customer bookings across your events.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" description="Bookings for your events will appear here." />
      ) : (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {bookings.map((b) => (
              <Card key={b._id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#64748B]">{b.bookingReference}</span>
                  <Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge>
                </div>
                <p className="font-semibold text-sm text-[#111827]">{b.event?.title}</p>
                <p className="text-xs text-[#64748B] truncate">
                  {b.user?.name} ({b.user?.email})
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] text-xs">
                  <span className="text-[#64748B]">{b.quantity} ticket(s)</span>
                  <span className="font-bold text-sm text-[#111827]">{formatMoney(b.totalAmount)}</span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto space-y-4">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{b.bookingReference}</td>
                    <td className="py-3 pr-4 font-medium">{b.event?.title}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{b.user?.name} ({b.user?.email})</td>
                    <td className="py-3 pr-4">{b.quantity}</td>
                    <td className="py-3 pr-4 font-semibold">{formatMoney(b.totalAmount)}</td>
                    <td className="py-3"><Badge tone={statusBadgeTone(b.status)}>{b.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

export function OrganizerAttendeesPage() {
  const [selectedEventId, setSelectedEventId] = useState('');

  const { data: eventsRes } = useQuery({
    queryKey: ['organizer', 'events', 'all'],
    queryFn: () => organizerApi.events({ limit: 50 })
  });

  const events = useMemo(() => eventsRes?.data || [], [eventsRes?.data]);

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0]._id);
    }
  }, [events, selectedEventId]);

  const { data: attendeesRes, isLoading } = useQuery({
    queryKey: ['organizer', 'attendees', selectedEventId],
    queryFn: () => organizerApi.attendees(selectedEventId),
    enabled: Boolean(selectedEventId)
  });

  const handleExportCsv = async () => {
    if (!selectedEventId) return;
    try {
      const blob = await organizerApi.exportAttendeesCsv(selectedEventId);
      triggerBlobDownload(blob, `attendees-${selectedEventId}.csv`);
    } catch {
      toast.error('Failed to export attendee list');
    }
  };

  const attendees = attendeesRes?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Attendee Management</h1>
          <p className="text-sm text-[#64748B]">Inspect attendees and export CSV check-in sheets.</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Select event"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl"
          >
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>{ev.title}</option>
            ))}
          </select>
          <Button variant="outline" size="sm" disabled={!selectedEventId} onClick={handleExportCsv}>
            <Download className="w-4 h-4" /> Export CSV
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : attendees.length === 0 ? (
        <EmptyState icon={Users} title="No attendees for this event" description="Attendees appear once tickets are booked." />
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {attendees.map((a) => (
              <Card key={a.bookingId} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#64748B]">{a.bookingReference}</span>
                  <Badge tone={statusBadgeTone(a.status)}>{a.status}</Badge>
                </div>
                <p className="font-semibold text-sm text-[#111827]">{a.attendeeName}</p>
                <p className="text-xs text-[#64748B] truncate">{a.attendeeEmail}</p>
                <p className="text-xs text-[#64748B] pt-1.5 border-t border-[#E5E7EB]">
                  Tickets: <strong className="text-[#111827]">{a.quantity}</strong>
                </p>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block p-5 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2 pr-4">Booking Ref</th>
                  <th className="py-2 pr-4">Attendee</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Tickets</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {attendees.map((a) => (
                  <tr key={a.bookingId}>
                    <td className="py-3 pr-4 font-mono text-xs">{a.bookingReference}</td>
                    <td className="py-3 pr-4 font-medium">{a.attendeeName}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{a.attendeeEmail}</td>
                    <td className="py-3 pr-4">{a.quantity}</td>
                    <td className="py-3"><Badge tone={statusBadgeTone(a.status)}>{a.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

export function OrganizerReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['organizer', 'reports'],
    queryFn: () => organizerApi.revenueReport()
  });

  const rows = data?.data || [];

  const downloadAttendeeExport = async (eventId) => {
    try {
      const blob = await organizerApi.exportAttendeesCsv(eventId);
      triggerBlobDownload(blob, `attendees-${eventId}.csv`);
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Export &amp; Revenue Reports</h1>
        <p className="text-sm text-[#64748B]">Per-event ticket sales and exportable CSV attendee lists.</p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="No report rows" description="Create events to generate reports." />
      ) : (
        <Card className="p-5 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-[#64748B] border-b border-[#E5E7EB]">
              <tr>
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Sold</th>
                <th className="py-2 pr-4">Revenue</th>
                <th className="py-2">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((r) => (
                <tr key={r.eventId}>
                  <td className="py-3 pr-4 font-mono text-xs">{r.eventCode}</td>
                  <td className="py-3 pr-4 font-medium">{r.title}</td>
                  <td className="py-3 pr-4 text-[#64748B]">{formatDateOnly(r.startDate)}</td>
                  <td className="py-3 pr-4">{r.ticketsSold} / {r.totalCapacity}</td>
                  <td className="py-3 pr-4 font-semibold">{formatMoney(r.grossRevenue)}</td>
                  <td className="py-3">
                    <Button variant="outline" size="sm" onClick={() => downloadAttendeeExport(r.eventId)}>
                      <Download className="w-3.5 h-3.5" /> Attendees CSV
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export function OrganizerProfilePage() {
  return <CustomerProfilePage />;
}
