import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Edit, Eye, Plus, QrCode, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { categoriesApi, eventsApi, organizerApi, ticketsApi } from '../../api/services';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Pagination,
  Skeleton,
  statusBadgeTone
} from '../../components/ui/Primitives';
import { formatCurrency, formatDateTime, getApiErrorMessage } from '../../utils/formatters';

export function OrganizerEventsPage() {
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['organizer', 'events', page],
    queryFn: () => organizerApi.events({ page, limit: 10 })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => eventsApi.remove(id),
    onSuccess: () => {
      toast.success('Event deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['organizer'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const events = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">My Events</h1>
          <p className="text-sm text-[#64748B]">Create, update, and monitor your published and draft events.</p>
        </div>
        <Link to="/organizer/events/new">
          <Button><Plus className="w-4 h-4" /> Create Event</Button>
        </Link>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events yet"
          description="Launch your first event to start accepting ticket bookings."
          action={<Link to="/organizer/events/new"><Button>Create Event</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <Card key={ev._id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#64748B]">{ev.eventCode}</span>
                  <Badge tone={statusBadgeTone(ev.status)}>{ev.status}</Badge>
                </div>
                <h2 className="text-base font-semibold text-[#111827]">{ev.title}</h2>
                <p className="text-xs text-[#64748B]">
                  {formatDateTime(ev.startDate)} • {ev.venueName}, {ev.city} •{' '}
                  {ev.availableSeats}/{ev.totalCapacity} seats left • {formatCurrency(ev.ticketPrice)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/organizer/events/${ev._id}`}>
                  <Button variant="outline" size="sm"><Eye className="w-3.5 h-3.5" /> Details &amp; Scan</Button>
                </Link>
                <Link to={`/organizer/events/${ev._id}/edit`}>
                  <Button variant="outline" size="sm"><Edit className="w-3.5 h-3.5" /> Edit</Button>
                </Link>
                <Button variant="danger" size="sm" onClick={() => setDeleteTarget(ev)}>
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </Button>
              </div>
            </Card>
          ))}
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Event"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(deleteTarget._id)}
            >
              Delete Event
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#64748B]">
          Delete <strong className="text-[#111827]">{deleteTarget?.title}</strong>? Events with active bookings cannot be deleted.
        </p>
      </Modal>
    </div>
  );
}

export function OrganizerEventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    eventCode: '',
    title: '',
    description: '',
    category: '',
    venueName: '',
    venueAddress: '',
    city: '',
    state: '',
    country: 'India',
    latitude: '',
    longitude: '',
    startDate: '',
    endDate: '',
    ticketPrice: 499,
    totalCapacity: 100,
    bannerUrl: '',
    status: 'PUBLISHED',
    tags: ''
  });
  const [bannerFile, setBannerFile] = useState(null);

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list()
  });

  const { data: existingRes } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id),
    enabled: isEdit
  });

  useEffect(() => {
    const ev = existingRes?.data;
    if (ev) {
      setForm({
        eventCode: ev.eventCode || '',
        title: ev.title || '',
        description: ev.description || '',
        category: ev.category?._id || ev.category || '',
        venueName: ev.venueName || '',
        venueAddress: ev.venueAddress || '',
        city: ev.city || '',
        state: ev.state || '',
        country: ev.country || 'India',
        latitude: ev.latitude ?? '',
        longitude: ev.longitude ?? '',
        startDate: ev.startDate ? new Date(ev.startDate).toISOString().slice(0, 16) : '',
        endDate: ev.endDate ? new Date(ev.endDate).toISOString().slice(0, 16) : '',
        ticketPrice: ev.ticketPrice ?? 0,
        totalCapacity: ev.totalCapacity ?? 100,
        bannerUrl: ev.bannerUrl || '',
        status: ev.status || 'PUBLISHED',
        tags: Array.isArray(ev.tags) ? ev.tags.join(', ') : ''
      });
    }
  }, [existingRes]);

  const saveMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (isEdit && k === 'totalCapacity') return;
        if (v !== '' && v !== null && v !== undefined) {
          fd.append(k, v);
        }
      });
      if (bannerFile) {
        fd.append('banner', bannerFile);
      }
      return isEdit ? eventsApi.update(id, fd) : eventsApi.create(fd);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Event updated successfully' : 'Event created successfully');
      queryClient.invalidateQueries({ queryKey: ['organizer'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      navigate('/organizer/events');
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const categories = categoriesRes?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">{isEdit ? 'Edit Event' : 'Create Event'}</h1>
        <p className="text-sm text-[#64748B]">Configure venue details, schedule, pricing, and capacity.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={(e) => saveMutation.mutate(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Unique Event Code</label>
              <input
                required
                value={form.eventCode}
                onChange={(e) => setForm({ ...form, eventCode: e.target.value.toUpperCase() })}
                placeholder="EVT-CONF-2027"
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Event Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Annual Architecture Summit"
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Ticket Price (INR)</label>
              <input
                required
                type="number"
                min="0"
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            {!isEdit && (
              <div>
                <label className="block text-xs font-medium mb-1">Total Capacity</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.totalCapacity}
                  onChange={(e) => setForm({ ...form, totalCapacity: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
            )}
            {isEdit && (
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                >
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Start Date &amp; Time</label>
              <input
                required
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Date &amp; Time</label>
              <input
                required
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Venue Name"
              value={form.venueName}
              onChange={(e) => setForm({ ...form, venueName: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
            <input
              required
              placeholder="Venue Address"
              value={form.venueAddress}
              onChange={(e) => setForm({ ...form, venueAddress: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
            <input
              required
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
            <input
              required
              placeholder="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Banner Image URL (optional)</label>
              <input
                placeholder="https://..."
                value={form.bannerUrl}
                onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Or Upload Banner Image</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
                className="w-full text-xs border border-[#E5E7EB] rounded-xl p-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate('/organizer/events')}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {isEdit ? 'Save Changes' : 'Publish Event'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function OrganizerEventDetailsPage() {
  const { id } = useParams();
  const [scanInput, setScanInput] = useState({ ticketCode: '', qrSignature: '', redeem: true });
  const [scanResult, setScanResult] = useState(null);

  const { data: eventRes, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id)
  });

  const verifyMutation = useMutation({
    mutationFn: (e) => {
      e.preventDefault();
      return ticketsApi.verify(scanInput);
    },
    onSuccess: (res) => {
      setScanResult(res.data);
      toast.success(res.message);
    },
    onError: (err) => {
      setScanResult(null);
      toast.error(getApiErrorMessage(err));
    }
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  const ev = eventRes?.data;
  if (!ev) return <EmptyState title="Event not found" />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono text-[#64748B]">{ev.eventCode}</p>
        <h1 className="text-2xl font-bold text-[#111827]">{ev.title}</h1>
        <p className="text-sm text-[#64748B]">
          {ev.availableSeats}/{ev.totalCapacity} seats available • {formatDateTime(ev.startDate)}
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
          <QrCode className="w-4 h-4 text-[#6D4AFF]" /> Ticket Verification &amp; Venue Check-in
        </h2>
        <form onSubmit={(e) => verifyMutation.mutate(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Ticket Code (e.g. TKT-...)"
            value={scanInput.ticketCode}
            onChange={(e) => setScanInput({ ...scanInput, ticketCode: e.target.value })}
            className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <input
            required
            placeholder="QR Signature"
            value={scanInput.qrSignature}
            onChange={(e) => setScanInput({ ...scanInput, qrSignature: e.target.value })}
            className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
          <Button type="submit" loading={verifyMutation.isPending}>
            Verify &amp; Redeem
          </Button>
        </form>
        {scanResult && (
          <div className="p-3.5 rounded-xl bg-[#16A34A]/10 text-[#16A34A] text-sm font-medium">
            Checked in: {scanResult.ticket.ticketCode} ({scanResult.ticket.attendeeName})
          </div>
        )}
      </Card>
    </div>
  );
}

export function OrganizerInventoryPage() {
  const queryClient = useQueryClient();
  const [seatsByEvent, setSeatsByEvent] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['organizer', 'events', 'inventory'],
    queryFn: () => organizerApi.events({ limit: 50 })
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ eventId, seats }) => eventsApi.addSeats(eventId, Number(seats)),
    onSuccess: (_res, vars) => {
      toast.success('Seats added to inventory');
      setSeatsByEvent((prev) => ({ ...prev, [vars.eventId]: '' }));
      queryClient.invalidateQueries({ queryKey: ['organizer'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const events = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Manage Seat Inventory</h1>
        <p className="text-sm text-[#64748B]">Atomically release additional seat capacity for your events.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : events.length === 0 ? (
        <EmptyState title="No events to manage" description="Create an event first." />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <Card key={ev._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#111827]">{ev.title}</p>
                <p className="text-xs text-[#64748B]">
                  Available: <strong>{ev.availableSeats}</strong> / Capacity: <strong>{ev.totalCapacity}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  placeholder="+ Seats"
                  value={seatsByEvent[ev._id] || ''}
                  onChange={(e) => setSeatsByEvent({ ...seatsByEvent, [ev._id]: e.target.value })}
                  className="w-28 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <Button
                  size="sm"
                  disabled={!seatsByEvent[ev._id] || Number(seatsByEvent[ev._id]) < 1}
                  loading={addSeatsMutation.isPending}
                  onClick={() =>
                    addSeatsMutation.mutate({ eventId: ev._id, seats: seatsByEvent[ev._id] })
                  }
                >
                  Add Seats
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
