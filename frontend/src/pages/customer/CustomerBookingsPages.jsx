import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Download, Eye, QrCode, Ticket, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { bookingsApi, ticketsApi } from '../../api/services';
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
import {
  formatCurrency,
  formatDateTime,
  getApiErrorMessage,
  triggerBlobDownload
} from '../../utils/formatters';

export function CustomerBookingsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', 'me', { page, status: statusFilter }],
    queryFn: () =>
      bookingsApi.mine({
        page,
        limit: 8,
        ...(statusFilter ? { status: statusFilter } : {})
      })
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => bookingsApi.cancel(id, reason),
    onSuccess: () => {
      toast.success('Booking cancelled and seats restored.');
      setCancelTarget(null);
      setCancelReason('');
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const bookings = data?.data || [];
  const meta = data?.meta;

  const canCancelBooking = (b) =>
    ['PENDING_PAYMENT', 'CONFIRMED'].includes(b.status) &&
    b.event?.startDate &&
    new Date(b.event.startDate) > new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">My Bookings</h1>
          <p className="text-sm text-[#64748B]">Track booking status, payments, and cancellations.</p>
        </div>

        <select
          aria-label="Filter bookings by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl"
        >
          <option value="">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="REFUND_PENDING">Refund Pending</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings found"
          description="You haven't made any bookings matching this filter."
          action={<Link to="/events"><Button>Explore Events</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-[#64748B]">{booking.bookingReference}</span>
                  <Badge tone={statusBadgeTone(booking.status)}>{booking.status}</Badge>
                </div>
                <Link
                  to={`/dashboard/bookings/${booking._id}`}
                  className="text-base font-semibold text-[#111827] hover:text-[#6D4AFF] block"
                >
                  {booking.event?.title || 'Event'}
                </Link>
                <p className="text-xs text-[#64748B]">
                  {booking.quantity} ticket(s) • {formatDateTime(booking.event?.startDate)} •{' '}
                  {booking.event?.city}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-base font-bold text-[#111827] mr-2">
                  {formatCurrency(booking.totalAmount)}
                </span>
                <Link to={`/dashboard/bookings/${booking._id}`}>
                  <Button variant="outline" size="sm">
                    <Eye className="w-3.5 h-3.5" /> Details
                  </Button>
                </Link>
                {canCancelBooking(booking) && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelTarget(booking)}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </Button>
                )}
              </div>
            </Card>
          ))}
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Confirm Booking Cancellation"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Booking
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              onClick={() =>
                cancelMutation.mutate({ id: cancelTarget._id, reason: cancelReason })
              }
            >
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-[#64748B]">
          <p>
            Are you sure you want to cancel booking{' '}
            <strong className="text-[#111827]">{cancelTarget?.bookingReference}</strong> for{' '}
            <strong className="text-[#111827]">{cancelTarget?.event?.title}</strong>?
          </p>
          <p>Cancelled tickets will be returned to event inventory immediately.</p>
          <textarea
            rows={2}
            placeholder="Reason for cancellation (optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl text-[#111827]"
          />
        </div>
      </Modal>
    </div>
  );
}

export function BookingDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingsApi.getById(id)
  });

  const cancelMutation = useMutation({
    mutationFn: () => bookingsApi.cancel(id, 'Cancelled from booking details'),
    onSuccess: () => {
      toast.success('Booking cancelled');
      setConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const handleDownloadPdf = async (ticket) => {
    try {
      const blob = await ticketsApi.downloadPdf(ticket._id);
      triggerBlobDownload(blob, `${ticket.ticketCode}.pdf`);
    } catch {
      toast.error('Failed to download PDF ticket');
    }
  };

  if (isLoading) return <Skeleton className="h-72 w-full" />;

  const details = data?.data;
  if (!details?.booking) {
    return <EmptyState icon={Ticket} title="Booking not found" />;
  }

  const { booking, tickets = [], payment, refund } = details;
  const canCancel =
    ['PENDING_PAYMENT', 'CONFIRMED'].includes(booking.status) &&
    new Date(booking.event?.startDate) > new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#64748B]">{booking.bookingReference}</p>
          <h1 className="text-2xl font-bold text-[#111827]">{booking.event?.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusBadgeTone(booking.status)}>{booking.status}</Badge>
          {canCancel && (
            <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
              Cancel Booking
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5 space-y-2 text-sm">
          <h2 className="font-semibold text-[#111827]">Booking Summary</h2>
          <div className="flex justify-between text-[#64748B]">
            <span>Quantity</span>
            <span className="text-[#111827] font-medium">{booking.quantity}</span>
          </div>
          <div className="flex justify-between text-[#64748B]">
            <span>Snapshot Ticket Price</span>
            <span className="text-[#111827] font-medium">
              {formatCurrency(booking.ticketPriceSnapshot)}
            </span>
          </div>
          {booking.discountAmount > 0 && (
            <div className="flex justify-between text-[#16A34A]">
              <span>Coupon Discount ({booking.couponCode})</span>
              <span>-{formatCurrency(booking.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-[#111827] pt-2 border-t border-[#E5E7EB]">
            <span>Total</span>
            <span>{formatCurrency(booking.totalAmount)}</span>
          </div>
        </Card>

        <Card className="p-5 space-y-2 text-sm">
          <h2 className="font-semibold text-[#111827]">Payment &amp; Event Info</h2>
          <p className="text-[#64748B]">
            Payment Status: <strong className="text-[#111827]">{booking.paymentStatus}</strong>
          </p>
          {payment?.razorpayPaymentId && (
            <p className="text-[#64748B]">
              Payment Ref: <code className="text-[#111827]">{payment.razorpayPaymentId}</code>
            </p>
          )}
          {refund && (
            <p className="text-[#64748B]">
              Refund Status: <strong className="text-[#111827]">{refund.status}</strong>
            </p>
          )}
          <p className="text-[#64748B]">
            Venue: {booking.event?.venueName}, {booking.event?.city}
          </p>
          <p className="text-[#64748B]">Starts: {formatDateTime(booking.event?.startDate)}</p>
        </Card>
      </div>

      {tickets.length > 0 && (
        <Card className="p-6 space-y-4">
          <h2 className="font-semibold text-[#111827]">Issued Digital Tickets</h2>
          <div className="divide-y divide-[#E5E7EB]">
            {tickets.map((ticket) => (
              <div key={ticket._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#111827]">{ticket.ticketCode}</p>
                  <p className="text-xs text-[#64748B]">{ticket.attendeeName}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={statusBadgeTone(ticket.status)}>{ticket.status}</Badge>
                  <Button variant="outline" size="sm" onClick={() => handleDownloadPdf(ticket)}>
                    <Download className="w-3.5 h-3.5" /> PDF Pass
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Cancel Booking"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Back</Button>
            <Button variant="danger" loading={cancelMutation.isPending} onClick={() => cancelMutation.mutate()}>
              Confirm Cancel
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#64748B]">
          This action cancels your booking and restores {booking.quantity} ticket(s) to inventory.
        </p>
      </Modal>
    </div>
  );
}

export function DigitalTicketsPage() {
  const [qrModal, setQrModal] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['tickets', 'me'],
    queryFn: () => ticketsApi.mine()
  });

  const openQrPreview = async (ticketId) => {
    try {
      const res = await ticketsApi.getById(ticketId);
      setQrModal(res.data);
    } catch {
      toast.error('Failed to load QR pass');
    }
  };

  const handleDownloadPdf = async (ticket) => {
    try {
      const blob = await ticketsApi.downloadPdf(ticket._id);
      triggerBlobDownload(blob, `${ticket.ticketCode}.pdf`);
    } catch {
      toast.error('Failed to download PDF pass');
    }
  };

  const tickets = data?.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111827]">Digital Tickets</h1>
        <p className="text-sm text-[#64748B]">Present your QR pass or downloadable PDF at the venue entrance.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No digital tickets yet"
          description="Confirmed event bookings will generate downloadable QR passes here."
          action={<Link to="/events"><Button>Discover Events</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tickets.map((t) => (
            <Card key={t._id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#6D4AFF]">{t.ticketCode}</p>
                  <h3 className="font-semibold text-[#111827] mt-0.5">{t.event?.title}</h3>
                  <p className="text-xs text-[#64748B] mt-1">
                    {formatDateTime(t.event?.startDate)} • {t.event?.venueName}
                  </p>
                </div>
                <Badge tone={statusBadgeTone(t.status)}>{t.status}</Badge>
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openQrPreview(t._id)}>
                  <QrCode className="w-3.5 h-3.5" /> View QR
                </Button>
                <Button size="sm" onClick={() => handleDownloadPdf(t)}>
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(qrModal)}
        onClose={() => setQrModal(null)}
        title={`Ticket Pass • ${qrModal?.ticket?.ticketCode || ''}`}
      >
        {qrModal && (
          <div className="text-center space-y-4">
            <img
              src={qrModal.qrCodeDataUrl}
              alt="Ticket QR Code"
              className="w-52 h-52 mx-auto border border-[#E5E7EB] rounded-2xl p-2 bg-white"
            />
            <div className="text-sm">
              <p className="font-semibold text-[#111827]">{qrModal.ticket.event?.title}</p>
              <p className="text-xs text-[#64748B] mt-1">
                Attendee: {qrModal.ticket.attendeeName} • Status: {qrModal.ticket.status}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
