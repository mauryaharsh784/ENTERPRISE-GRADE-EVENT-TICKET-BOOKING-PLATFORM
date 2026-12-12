import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BellPlus,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Heart,
  MapPin,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Tag,
  Ticket,
  UserCheck
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  couponsApi,
  eventsApi,
  paymentsApi,
  usersApi,
  wishlistApi
} from '../../api/services';
import { EventCard, getResponsiveEventGridClass } from '../../components/events/EventCard';
import { FaqAccordion } from '../../components/ui/FaqAccordion';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  EventDetailsSkeleton,
  Modal
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import {
  formatCurrency,
  formatDateTime,
  getApiErrorMessage,
  loadRazorpayCheckoutScript
} from '../../utils/formatters';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80';

export function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [quantity, setQuantity] = useState(1);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [bookingOutcome, setBookingOutcome] = useState(null); // { state: 'confirmed' | 'failed' | 'pending_razorpay', booking, order }
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  const { data: eventRes, isLoading, isError } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id)
  });

  const { data: similarRes } = useQuery({
    queryKey: ['event', id, 'similar'],
    queryFn: () => eventsApi.similar(id),
    enabled: Boolean(id)
  });

  const { data: reviewsRes } = useQuery({
    queryKey: ['event', id, 'reviews'],
    queryFn: () => eventsApi.reviews(id),
    enabled: Boolean(id)
  });

  const { data: wishlistRes } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.list(),
    enabled: isAuthenticated
  });

  const { data: relatedRes } = useQuery({
    queryKey: ['events', 'related-upcoming'],
    queryFn: () => eventsApi.search({ limit: 4 }),
    enabled: Boolean(id)
  });

  useEffect(() => {
    if (isAuthenticated && id) {
      usersApi.recordView(id).catch(() => {});
    }
  }, [id, isAuthenticated]);

  const event = eventRes?.data;
  const similarEvents = similarRes?.data || [];
  const relatedEvents = (relatedRes?.data || [])
    .filter((ev) => ev._id !== id && !similarEvents.some((s) => s._id === ev._id))
    .slice(0, 3);
  const reviewsData = reviewsRes?.data || { reviews: [], averageRating: 0, reviewCount: 0 };
  const isWishlisted = (wishlistRes?.data || []).some((w) => w.event?._id === id);

  const wishlistMutation = useMutation({
    mutationFn: () => wishlistApi.toggle(id),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: () => toast.error('Sign in to save events to your wishlist')
  });

  const waitlistMutation = useMutation({
    mutationFn: () => eventsApi.joinWaitlist(id),
    onSuccess: () => toast.success('You have been added to the waitlist!'),
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const couponMutation = useMutation({
    mutationFn: () =>
      couponsApi.validate({ code: couponCode.trim(), eventId: id, quantity }),
    onSuccess: (res) => {
      setAppliedCoupon(res.data);
      toast.success(`Promo code ${res.data.code} applied!`);
    },
    onError: (err) => {
      setAppliedCoupon(null);
      toast.error(getApiErrorMessage(err, 'Invalid promo code'));
    }
  });

  const reviewMutation = useMutation({
    mutationFn: () => eventsApi.submitReview(id, reviewForm),
    onSuccess: () => {
      toast.success('Review submitted');
      setReviewForm({ rating: 5, title: '', comment: '' });
      queryClient.invalidateQueries({ queryKey: ['event', id, 'reviews'] });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err))
  });

  const [bookingBusy, setBookingBusy] = useState(false);

  const handleBookNow = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setBookingBusy(true);
    try {
      const idempotencyKey = `web-${user._id}-${id}-${Date.now()}`;
      const bookRes = await eventsApi.book(id, {
        quantity,
        couponCode: appliedCoupon?.code || undefined,
        idempotencyKey
      });
      const createdBooking = bookRes.data;
      queryClient.invalidateQueries({ queryKey: ['event', id] });

      if (createdBooking.status === 'CONFIRMED') {
        setBookingOutcome({ state: 'confirmed', booking: createdBooking });
        toast.success('Booking confirmed! Your digital tickets are ready.');
        return;
      }

      // Paid booking -> create Razorpay order on server
      const orderRes = await paymentsApi.createOrder(createdBooking._id);
      const order = orderRes.data;
      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || order.keyId;

      const scriptLoaded =
        razorpayKey && !razorpayKey.includes('unconfigured') && !razorpayKey.includes('eventify123')
          ? await loadRazorpayCheckoutScript()
          : false;

      if (scriptLoaded && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: razorpayKey,
          amount: order.amountInPaise,
          currency: order.currency,
          name: 'Eventify',
          description: `${event.title} (${quantity} ticket${quantity > 1 ? 's' : ''})`,
          order_id: order.razorpayOrderId,
          prefill: {
            name: user.name,
            email: user.email,
            contact: user.phone || ''
          },
          theme: { color: '#6D4AFF' },
          handler: async (response) => {
            try {
              const verifyRes = await paymentsApi.verify({
                bookingId: createdBooking._id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });
              setBookingOutcome({ state: 'confirmed', booking: verifyRes.data.booking });
              queryClient.invalidateQueries({ queryKey: ['event', id] });
              toast.success('Payment verified and booking confirmed!');
            } catch (verifyErr) {
              toast.error(getApiErrorMessage(verifyErr, 'Payment verification failed'));
              setBookingOutcome({ state: 'failed', booking: createdBooking, reason: 'Signature verification failed' });
            }
          },
          modal: {
            ondismiss: async () => {
              await paymentsApi.failure({
                bookingId: createdBooking._id,
                razorpay_order_id: order.razorpayOrderId,
                reason: 'Checkout dismissed by user'
              });
              queryClient.invalidateQueries({ queryKey: ['event', id] });
              setBookingOutcome({
                state: 'failed',
                booking: createdBooking,
                reason: 'Payment cancelled before completion. Reserved seats were released.'
              });
            }
          }
        });
        rzp.open();
      } else {
        setBookingOutcome({
          state: 'pending_razorpay',
          booking: createdBooking,
          order
        });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete booking'));
    } finally {
      setBookingBusy(false);
    }
  };

  const handleReleasePendingHold = async () => {
    if (!bookingOutcome?.booking) return;
    try {
      await paymentsApi.failure({
        bookingId: bookingOutcome.booking._id,
        razorpay_order_id: bookingOutcome.order?.razorpayOrderId,
        reason: 'Razorpay key not configured in local environment'
      });
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      setBookingOutcome({
        state: 'failed',
        booking: bookingOutcome.booking,
        reason: 'Reservation cancelled and seats returned to event inventory.'
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (isLoading) {
    return <EventDetailsSkeleton />;
  }

  if (isError || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#111827]">Event not found</h1>
        <p className="text-sm text-[#64748B]">This event may have been removed or is unavailable.</p>
        <Link to="/events"><Button>Browse Events</Button></Link>
      </div>
    );
  }

  const isPast = new Date(event.startDate) <= new Date();
  const isSoldOut = event.availableSeats === 0;
  const isBookable = event.status === 'PUBLISHED' && !isPast && !isSoldOut;
  const subtotal = event.ticketPrice * quantity;
  const discount = appliedCoupon?.discountAmount || 0;
  const totalPayable = Math.max(0, subtotal - discount);

  const eventFaqs = [
    {
      q: 'How do I receive my tickets after booking?',
      a: 'Confirmed bookings immediately generate unique digital tickets with QR codes and a downloadable PDF pass inside My Bookings and Digital Tickets.'
    },
    {
      q: 'Can I cancel my booking if my plans change?',
      a: 'Yes. Confirmed bookings can be cancelled any time before the scheduled event start time from your Customer Dashboard. Cancelled seats automatically return to event inventory.'
    },
    {
      q: 'Are promo codes or group quantities supported?',
      a: 'You can select up to 20 seats per booking (subject to live availability) and apply valid event promo codes in the booking summary before checkout.'
    },
    {
      q: 'How is checkout protected?',
      a: 'Paid bookings are processed through Razorpay checkout with server-side signature verification, and unpaid reservation holds expire automatically without holding seats permanently.'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 lg:pb-12 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
        <Link to="/" className="hover:text-[#111827] transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />
        <Link to="/events" className="hover:text-[#111827] transition-colors">
          Explore Events
        </Link>
        {event.category?.name && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />
            <Link
              to={`/events?category=${event.category._id}`}
              className="hover:text-[#111827] transition-colors"
            >
              {event.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5 text-[#CBD5E1]" />
        <span className="font-medium text-[#111827] truncate max-w-[240px] sm:max-w-md">
          {event.title}
        </span>
      </nav>

      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-[#E5E7EB] bg-[#F8FAFC] aspect-[16/9] sm:aspect-[21/9] max-h-[440px]">
        <img
          src={event.bannerUrl || FALLBACK_BANNER}
          alt={event.title}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_BANNER) {
              e.currentTarget.src = FALLBACK_BANNER;
            }
          }}
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent"
        />
        <div className="absolute top-4 left-4 flex items-center gap-2">
          {event.isFeatured && (
            <Badge className="!bg-[#6D4AFF] !text-white !border-[#6D4AFF] shadow-sm">
              Featured Experience
            </Badge>
          )}
        </div>
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <button
            type="button"
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            onClick={() => wishlistMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 border border-[#E5E7EB] text-xs font-semibold text-[#111827] shadow-sm hover:bg-white transition-colors"
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
            {isWishlisted ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      {/* Main Content + Booking Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {event.category?.name && <Badge tone="primary">{event.category.name}</Badge>}
              <Badge>{event.eventCode}</Badge>
              {isSoldOut && <Badge tone="error">Sold Out</Badge>}
              {event.status === 'CANCELLED' && <Badge tone="error">Cancelled</Badge>}
              {isPast && <Badge tone="warning">Past Event</Badge>}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-[#111827]">{event.title}</h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <Card className="p-4 flex items-start gap-3 bg-[#F8FAFC]/60">
                <Calendar className="w-5 h-5 text-[#6D4AFF] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#111827]">Date &amp; Time</p>
                  <p className="text-[#64748B]">Starts: {formatDateTime(event.startDate)}</p>
                  <p className="text-[#64748B]">Ends: {formatDateTime(event.endDate)}</p>
                </div>
              </Card>

              <Card className="p-4 flex items-start gap-3 bg-[#F8FAFC]/60">
                <MapPin className="w-5 h-5 text-[#6D4AFF] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-[#111827]">{event.venueName}</p>
                  <p className="text-[#64748B]">{event.venueAddress}</p>
                  <p className="text-[#64748B]">
                    {event.city}, {event.state}, {event.country}
                  </p>
                </div>
              </Card>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-bold text-[#111827]">About this event</h2>
            <p className="text-[#374151] leading-relaxed whitespace-pre-line">{event.description}</p>
          </div>

          {event.organizer && (
            <Card className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#6D4AFF]/10 text-[#6D4AFF] flex items-center justify-center font-bold text-lg shrink-0">
                {(event.organizer.organizationName || event.organizer.name || 'O').slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-[#64748B] flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-[#16A34A]" /> Verified Organizer
                </p>
                <p className="font-semibold text-[#111827]">
                  {event.organizer.organizationName || event.organizer.name}
                </p>
                {event.organizer.bio && <p className="text-xs text-[#64748B] mt-0.5">{event.organizer.bio}</p>}
              </div>
            </Card>
          )}

          {/* Cancellation & Trust Summary */}
          <Card className="p-5 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#6D4AFF] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-sm space-y-1">
                <p className="font-semibold text-[#111827]">Flexible Pre-Event Cancellation &amp; Instant Passes</p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Cancel anytime before the event start time directly from your dashboard. Digital QR &amp; PDF tickets are issued immediately after confirmation.
                </p>
              </div>
            </div>
            <Link
              to="/cancellation-policy"
              className="text-xs font-semibold text-[#6D4AFF] hover:underline shrink-0"
            >
              Read policy →
            </Link>
          </Card>

          {/* Reviews Section */}
          <div className="space-y-5 pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#111827]">
                Attendee Reviews ({reviewsData.reviewCount})
              </h2>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span>{reviewsData.averageRating || 'New'}</span>
              </div>
            </div>

            {isAuthenticated && (
              <Card className="p-5 space-y-3 bg-[#F8FAFC]/60">
                <h3 className="text-sm font-semibold text-[#111827]">Write a review</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    aria-label="Rating"
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Star{r > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Headline (optional)"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Share your experience..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-xl"
                />
                <Button
                  size="sm"
                  loading={reviewMutation.isPending}
                  onClick={() => reviewMutation.mutate()}
                  disabled={reviewForm.comment.trim().length < 5}
                >
                  Submit Review
                </Button>
              </Card>
            )}

            <div className="space-y-3">
              {reviewsData.reviews.length === 0 ? (
                <EmptyState
                  embedded
                  icon={MessageSquare}
                  title="No reviews yet"
                  description={
                    isAuthenticated
                      ? 'Be the first attendee to share your thoughts on this event.'
                      : 'Sign in to share your experience after attending this event.'
                  }
                />
              ) : (
                reviewsData.reviews.map((rev) => (
                  <Card key={rev._id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#111827]">{rev.user?.name || 'Attendee'}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" /> {rev.rating}/5
                      </span>
                    </div>
                    {rev.title && <p className="text-sm font-medium text-[#111827]">{rev.title}</p>}
                    <p className="text-sm text-[#64748B]">{rev.comment}</p>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Event FAQs */}
          <div className="space-y-4 pt-4 border-t border-[#E5E7EB]">
            <h2 className="text-xl font-bold text-[#111827]">Booking &amp; Event FAQs</h2>
            <FaqAccordion items={eventFaqs} />
          </div>
        </div>

        {/* Sticky Booking Panel */}
        <div id="booking-panel" className="lg:sticky lg:top-24">
          <Card className="p-6 space-y-5 shadow-card">
            <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-4">
              <div>
                <p className="text-xs text-[#64748B]">Price per ticket</p>
                <p className="text-2xl font-bold text-[#111827]">
                  {formatCurrency(event.ticketPrice, event.currency)}
                </p>
              </div>
              <Badge tone={isSoldOut ? 'error' : 'success'}>
                {isSoldOut ? 'Sold Out' : `${event.availableSeats} / ${event.totalCapacity} left`}
              </Badge>
            </div>

            {isBookable ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#111827]">Ticket Quantity</span>
                  <div className="inline-flex items-center gap-2 border border-[#E5E7EB] rounded-xl p-1 bg-[#F8FAFC]">
                    <button
                      type="button"
                      aria-label="Decrease ticket quantity"
                      disabled={quantity <= 1}
                      onClick={() => {
                        setQuantity((q) => Math.max(1, q - 1));
                        setAppliedCoupon(null);
                      }}
                      className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center disabled:opacity-40"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span data-testid="ticket-quantity" className="w-8 text-center text-sm font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={quantity >= Math.min(20, event.availableSeats)}
                      onClick={() => {
                        setQuantity((q) => Math.min(20, event.availableSeats, q + 1));
                        setAppliedCoupon(null);
                      }}
                      className="w-8 h-8 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {event.ticketPrice > 0 && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-3" />
                      <input
                        type="text"
                        placeholder="Promo code (e.g. EVENTIFY10)"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="w-full pl-8 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-xl"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!couponCode.trim()}
                      loading={couponMutation.isPending}
                      onClick={() => couponMutation.mutate()}
                    >
                      Apply
                    </Button>
                  </div>
                )}

                <div className="bg-[#F8FAFC] rounded-2xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#64748B]">
                    <span>
                      {quantity} × {formatCurrency(event.ticketPrice, event.currency)}
                    </span>
                    <span>{formatCurrency(subtotal, event.currency)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#16A34A]">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>-{formatCurrency(discount, event.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-[#111827] pt-2 border-t border-[#E5E7EB]">
                    <span>Total Payable</span>
                    <span data-testid="booking-total">{formatCurrency(totalPayable, event.currency)}</span>
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  loading={bookingBusy}
                  onClick={handleBookNow}
                >
                  <Ticket className="w-4 h-4" />
                  {totalPayable === 0 ? 'Confirm Free Booking' : 'Proceed to Checkout'}
                </Button>
              </>
            ) : isSoldOut && !isPast && event.status === 'PUBLISHED' ? (
              <div className="space-y-3 text-center">
                <p className="text-sm text-[#64748B]">
                  All tickets are currently booked. Join the waitlist to be notified if seats open up.
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  loading={waitlistMutation.isPending}
                  onClick={() => {
                    if (!isAuthenticated) return navigate('/login');
                    waitlistMutation.mutate();
                  }}
                >
                  <BellPlus className="w-4 h-4" />
                  Join Event Waitlist
                </Button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] text-center text-sm text-[#64748B]">
                Ticket booking is closed for this event.
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Similar Events */}
      {similarEvents.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#E5E7EB]">
          <h2 className="text-2xl font-bold text-[#111827]">Similar Events You May Like</h2>
          <div className={getResponsiveEventGridClass(Math.min(similarEvents.length, 3))}>
            {similarEvents.slice(0, 3).map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Related Upcoming Events */}
      {relatedEvents.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-[#E5E7EB]">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold text-[#111827]">More Upcoming Experiences</h2>
            <Link to="/events" className="text-sm font-semibold text-[#6D4AFF] hover:underline">
              Explore all →
            </Link>
          </div>
          <div className={getResponsiveEventGridClass(Math.min(relatedEvents.length, 3))}>
            {relatedEvents.map((ev) => (
              <EventCard key={ev._id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Booking CTA Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E5E7EB] px-4 py-3 shadow-[0_-6px_24px_-6px_rgba(17,24,39,0.12)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#64748B]">
              {isBookable
                ? `${quantity} × ${formatCurrency(event.ticketPrice, event.currency)}`
                : 'Ticket availability'}
            </p>
            <p className="text-base font-bold text-[#111827] truncate">
              {isBookable
                ? formatCurrency(totalPayable, event.currency)
                : isSoldOut
                  ? 'Sold Out'
                  : 'Booking Closed'}
            </p>
          </div>
          {isBookable ? (
            <Button
              size="md"
              loading={bookingBusy}
              onClick={handleBookNow}
              className="shrink-0"
            >
              <Ticket className="w-4 h-4" />
              {totalPayable === 0 ? 'Confirm Free' : 'Book Seats'}
            </Button>
          ) : isSoldOut && !isPast && event.status === 'PUBLISHED' ? (
            <Button
              variant="outline"
              size="md"
              loading={waitlistMutation.isPending}
              onClick={() => {
                if (!isAuthenticated) return navigate('/login');
                waitlistMutation.mutate();
              }}
              className="shrink-0"
            >
              Join Waitlist
            </Button>
          ) : (
            <Button size="md" disabled className="shrink-0">
              Unavailable
            </Button>
          )}
        </div>
      </div>

      {/* Booking Outcome Modal */}
      <Modal
        open={Boolean(bookingOutcome)}
        onClose={() => setBookingOutcome(null)}
        title={
          bookingOutcome?.state === 'confirmed'
            ? 'Booking Confirmed'
            : bookingOutcome?.state === 'failed'
              ? 'Payment Not Completed'
              : 'Complete Razorpay Payment'
        }
      >
        {bookingOutcome?.state === 'confirmed' && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto" />
            <div>
              <p className="font-semibold text-[#111827]">
                Reference: {bookingOutcome.booking.bookingReference}
              </p>
              <p className="text-sm text-[#64748B] mt-1">
                Your digital QR tickets and PDF pass are ready in your dashboard.
              </p>
            </div>
            <div className="flex gap-3 justify-center pt-2">
              <Link to={`/dashboard/bookings/${bookingOutcome.booking._id}`}>
                <Button>View Booking &amp; Tickets</Button>
              </Link>
              <Link to="/dashboard/tickets">
                <Button variant="outline">All Passes</Button>
              </Link>
            </div>
          </div>
        )}

        {bookingOutcome?.state === 'failed' && (
          <div className="space-y-4 text-center">
            <AlertCircle className="w-12 h-12 text-[#DC2626] mx-auto" />
            <p className="text-sm text-[#64748B]">{bookingOutcome.reason}</p>
            <Button variant="outline" onClick={() => setBookingOutcome(null)}>
              Close
            </Button>
          </div>
        )}

        {bookingOutcome?.state === 'pending_razorpay' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-sm space-y-1">
              <p className="font-semibold text-[#111827]">
                Booking Reserved: {bookingOutcome.booking.bookingReference}
              </p>
              <p className="text-[#64748B]">
                Order ID: <code>{bookingOutcome.order.razorpayOrderId}</code>
              </p>
              <p className="text-[#64748B]">
                Amount: {formatCurrency(bookingOutcome.booking.totalAmount)}
              </p>
            </div>
            <p className="text-xs text-[#64748B]">
              Razorpay Test Mode live checkout requires valid <code>VITE_RAZORPAY_KEY_ID</code> and{' '}
              <code>RAZORPAY_KEY_ID</code>/<code>RAZORPAY_KEY_SECRET</code> credentials in your environment.
              Unpaid holds automatically expire and release seats.
            </p>
            <div className="flex flex-wrap gap-2 justify-end">
              <Button variant="outline" onClick={handleReleasePendingHold}>
                Cancel &amp; Release Seats
              </Button>
              <Link to={`/dashboard/bookings/${bookingOutcome.booking._id}`}>
                <Button>View Pending Booking</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
