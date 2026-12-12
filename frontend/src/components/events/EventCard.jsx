import { Calendar, Clock, Heart, MapPin, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatDateOnly } from '../../utils/formatters';
import { Badge } from '../ui/Primitives';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80';

export function getResponsiveEventGridClass(count) {
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 gap-6';
  if (count === 4) return 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6';
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
}

export function EventCard({
  event,
  wishlisted = false,
  onToggleWishlist,
  badgeExtra = null,
  eagerImage = false
}) {
  const [imgSrc, setImgSrc] = useState(event.bannerUrl || FALLBACK_BANNER);
  const isSoldOut = event.availableSeats === 0;
  const isCancelled = event.status === 'CANCELLED';
  const isPast = event.endDate ? new Date(event.endDate) < new Date() : false;
  const isUnavailable = isSoldOut || isCancelled || isPast;
  const isLowAvailability =
    !isUnavailable &&
    event.availableSeats > 0 &&
    (event.availableSeats <= 10 ||
      (event.totalCapacity > 0 && event.availableSeats / event.totalCapacity <= 0.15));

  const startTimeLabel = event.startDate
    ? new Date(event.startDate).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

  return (
    <article className="group h-full bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-soft hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div className="relative aspect-[16/10] bg-[#F8FAFC] overflow-hidden shrink-0">
        <Link to={`/events/${event._id}`} className="block w-full h-full">
          <img
            src={imgSrc}
            alt={event.title}
            loading={eagerImage ? 'eager' : 'lazy'}
            onError={() => setImgSrc(FALLBACK_BANNER)}
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#111827]/60 via-transparent to-[#111827]/20 pointer-events-none"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pr-12">
          {event.category?.name && (
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-white/95 text-[#111827] border border-[#E5E7EB] shadow-sm">
              {event.category.name}
            </span>
          )}
          {event.isFeatured && (
            <Badge
              tone="primary"
              className="!bg-[#6D4AFF] !text-white !border-[#6D4AFF] shadow-sm"
            >
              Featured
            </Badge>
          )}
          {isSoldOut && (
            <Badge
              tone="error"
              className="!bg-[#DC2626] !text-white !border-[#DC2626] shadow-sm"
            >
              Sold Out
            </Badge>
          )}
        </div>

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(event._id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#E5E7EB] flex items-center justify-center text-[#64748B] hover:text-[#DC2626] active:scale-95 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
          </button>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111827]/75 backdrop-blur-xs text-[11px] font-medium">
            <Calendar className="w-3 h-3" />
            <span>{formatDateOnly(event.startDate)}</span>
            {startTimeLabel && (
              <>
                <span aria-hidden="true">•</span>
                <Clock className="w-3 h-3" />
                <span>{startTimeLabel}</span>
              </>
            )}
          </span>
          {badgeExtra}
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B]">
            <span className="font-mono truncate">{event.eventCode}</span>
            {isSoldOut ? (
              <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold">
                <Ticket className="w-3.5 h-3.5" />
                Sold Out
              </span>
            ) : isLowAvailability ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#B45309] font-semibold">
                Only {event.availableSeats} left
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#64748B]">
                <Ticket className="w-3.5 h-3.5 text-[#6D4AFF]" />
                {event.availableSeats} seats left
              </span>
            )}
          </div>

          <Link
            to={`/events/${event._id}`}
            className="block text-base font-bold text-[#111827] group-hover:text-[#6D4AFF] transition-colors line-clamp-2 min-h-[2.75rem] leading-snug focus:outline-none focus:underline"
          >
            {event.title}
          </Link>

          <p className="text-xs text-[#64748B] flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#6D4AFF]" />
            <span>
              {event.venueName}, {event.city}
            </span>
          </p>
        </div>

        <div className="pt-3.5 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Ticket Price</p>
            <p className="text-base font-bold text-[#111827]">
              {formatCurrency(event.ticketPrice, event.currency)}
            </p>
          </div>
          {isUnavailable ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="px-4 py-2.5 rounded-xl bg-[#E5E7EB] text-[#64748B] text-xs font-semibold cursor-not-allowed"
            >
              {isCancelled ? 'Cancelled' : isPast ? 'Ended' : 'Sold Out'}
            </button>
          ) : (
            <Link
              to={`/events/${event._id}`}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38F2] active:scale-[0.98] text-white text-xs font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/40 focus:ring-offset-2"
            >
              Book Seats
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
