import { ArrowRight, Calendar, Clock, Flame, Heart, MapPin, Sparkles, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatDateOnly } from '../../utils/formatters';
import { Badge } from '../ui/Primitives';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80';

export function getResponsiveEventGridClass(count) {
  if (count === 1) return 'grid grid-cols-1 gap-6';
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 gap-6';
  if (count === 4) return 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6';
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
}

function getAvailabilityMeta(event) {
  const isSoldOut = event.availableSeats === 0;
  const isCancelled = event.status === 'CANCELLED';
  const isPast = event.endDate ? new Date(event.endDate) < new Date() : false;
  const isUnavailable = isSoldOut || isCancelled || isPast;
  const isLowAvailability =
    !isUnavailable &&
    event.availableSeats > 0 &&
    event.availableSeats <= 10;

  let ctaLabel = 'Book Now';
  if (isCancelled) ctaLabel = 'Cancelled';
  else if (isPast) ctaLabel = 'Ended';
  else if (isSoldOut) ctaLabel = 'Sold Out';
  else if (event.ticketPrice === 0) ctaLabel = 'Reserve Free Pass';

  return { isSoldOut, isCancelled, isPast, isUnavailable, isLowAvailability, ctaLabel };
}

function formatStartTime(startDate) {
  if (!startDate) return '';
  return new Date(startDate).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function WishlistHeartButton({ wishlisted, onClick, className = '' }) {
  if (!onClick) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      className={`w-9 h-9 rounded-full bg-white/95 border border-[#E5E7EB] flex items-center justify-center text-[#64748B] hover:text-[#DC2626] active:scale-90 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30 ${className}`}
    >
      <Heart className={`w-4 h-4 transition-transform ${wishlisted ? 'fill-[#DC2626] text-[#DC2626] scale-110' : ''}`} />
    </button>
  );
}

/**
 * Reusable Eventify Event Card across five commercial variants:
 * - "standard": Balanced discovery grid card
 * - "featured": Elevated card with taller framing and "Get Tickets" CTA
 * - "horizontal": Compact horizontal card (thumbnail left, details right)
 * - "spotlight": Full-width editorial split showcase card (great for 1-item collections)
 * - "trending": Discovery card with optional rank indicator & real popularity pill
 */
export function EventCard({
  event,
  variant = 'standard',
  wishlisted = false,
  onToggleWishlist,
  badgeExtra = null,
  rank = null,
  eagerImage = false
}) {
  const [imgSrc, setImgSrc] = useState(event.bannerUrl || FALLBACK_BANNER);
  const { isSoldOut, isUnavailable, isLowAvailability, ctaLabel } = getAvailabilityMeta(event);
  const startTimeLabel = formatStartTime(event.startDate);
  const paidActionLabel = variant === 'featured' || variant === 'spotlight' ? 'Get Tickets' : ctaLabel;
  const resolvedCtaLabel = !isUnavailable && event.ticketPrice > 0 ? paidActionLabel : ctaLabel;

  // Variant: Full-width Editorial Spotlight
  if (variant === 'spotlight') {
    return (
      <article className="group bg-white border border-[#E5E7EB] rounded-3xl overflow-hidden shadow-card hover:shadow-elevated transition-all duration-300 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] bg-[#F8FAFC] overflow-hidden">
          <Link to={`/events/${event._id}`} className="block w-full h-full">
            <img
              src={imgSrc}
              alt={event.title}
              loading={eagerImage ? 'eager' : 'lazy'}
              onError={() => setImgSrc(FALLBACK_BANNER)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#111827]/65 via-transparent to-[#111827]/15 pointer-events-none"
            />
          </Link>

          <div className="absolute top-4 left-4 flex flex-wrap gap-2 pr-12">
            {event.category?.name && (
              <span className="px-3 py-1 text-xs font-medium rounded-full bg-white/95 text-[#111827] border border-[#E5E7EB] shadow-sm">
                {event.category.name}
              </span>
            )}
            {event.isFeatured && (
              <Badge tone="primary" className="!bg-[#6D4AFF] !text-white !border-[#6D4AFF] shadow-sm">
                Featured
              </Badge>
            )}
            {isSoldOut && (
              <Badge tone="error" className="!bg-[#DC2626] !text-white !border-[#DC2626] shadow-sm">
                Sold Out
              </Badge>
            )}
          </div>

          <WishlistHeartButton
            wishlisted={wishlisted}
            onClick={onToggleWishlist ? () => onToggleWishlist(event._id) : null}
            className="absolute top-4 right-4"
          />

          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-white pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111827]/80 backdrop-blur-xs text-xs font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>{formatDateOnly(event.startDate)}</span>
              {startTimeLabel && (
                <>
                  <span aria-hidden="true">•</span>
                  <Clock className="w-3.5 h-3.5 text-[#C4B5FD]" />
                  <span>{startTimeLabel}</span>
                </>
              )}
            </span>
            {badgeExtra}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-gradient-to-br from-white to-[#F8FAFC]/80">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              {isLowAvailability ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#B45309] font-semibold">
                  Only {event.availableSeats} seats left
                </span>
              ) : !isSoldOut ? (
                <span className="inline-flex items-center gap-1 text-[#64748B]">
                  <Ticket className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  {event.availableSeats} seats available
                </span>
              ) : null}
            </div>

            <Link
              to={`/events/${event._id}`}
              className="block text-2xl sm:text-3xl font-bold text-[#111827] group-hover:text-[#6D4AFF] transition-colors leading-tight focus:outline-none focus:underline"
            >
              {event.title}
            </Link>

            {event.description && (
              <p className="text-sm text-[#64748B] line-clamp-3 leading-relaxed">
                {event.description}
              </p>
            )}

            <p className="text-sm text-[#374151] flex items-center gap-2 pt-1">
              <MapPin className="w-4 h-4 shrink-0 text-[#6D4AFF]" />
              <span>
                {event.venueName}, {event.city}
              </span>
            </p>
          </div>

          <div className="pt-5 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Ticket Price</p>
              <p className="text-2xl font-extrabold text-[#111827]">
                {formatCurrency(event.ticketPrice, event.currency)}
              </p>
            </div>
            {isUnavailable ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="px-5 py-3 rounded-xl bg-[#E5E7EB] text-[#64748B] text-sm font-semibold cursor-not-allowed"
              >
                {resolvedCtaLabel}
              </button>
            ) : (
              <Link
                to={`/events/${event._id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38F2] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/40 focus:ring-offset-2"
              >
                {resolvedCtaLabel}
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Variant: Compact Horizontal Card
  if (variant === 'horizontal') {
    return (
      <article className="group bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-soft hover:shadow-card hover:border-[#6D4AFF]/35 transition-all duration-200 flex flex-col sm:flex-row">
        <div className="relative sm:w-44 md:w-48 aspect-[16/10] sm:aspect-auto bg-[#F8FAFC] overflow-hidden shrink-0">
          <Link to={`/events/${event._id}`} className="block w-full h-full">
            <img
              src={imgSrc}
              alt={event.title}
              loading={eagerImage ? 'eager' : 'lazy'}
              onError={() => setImgSrc(FALLBACK_BANNER)}
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            />
          </Link>
          {event.category?.name && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-white/95 text-[#111827] border border-[#E5E7EB] shadow-sm">
              {event.category.name}
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5 flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6D4AFF]">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateOnly(event.startDate)}
                {startTimeLabel && <span>• {startTimeLabel}</span>}
              </span>
              <WishlistHeartButton
                wishlisted={wishlisted}
                onClick={onToggleWishlist ? () => onToggleWishlist(event._id) : null}
                className="w-7 h-7"
              />
            </div>

            <Link
              to={`/events/${event._id}`}
              className="block text-base font-bold text-[#111827] group-hover:text-[#6D4AFF] transition-colors line-clamp-2 leading-snug"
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

          <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#111827]">
                {formatCurrency(event.ticketPrice, event.currency)}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {isSoldOut ? 'No seats left' : `${event.availableSeats} seats left`}
              </p>
            </div>
            {isUnavailable ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="px-3.5 py-2 rounded-xl bg-[#E5E7EB] text-[#64748B] text-xs font-semibold cursor-not-allowed"
              >
                {resolvedCtaLabel}
              </button>
            ) : (
              <Link
                to={`/events/${event._id}`}
                className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38F2] text-white text-xs font-semibold shadow-sm transition-all"
              >
                {resolvedCtaLabel}
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Standard, Featured, & Trending Card Layouts
  const isFeaturedVariant = variant === 'featured';
  const isTrendingVariant = variant === 'trending';

  return (
    <article
      className={`group h-full bg-white border rounded-2xl overflow-hidden transition-all duration-200 flex flex-col ${
        isFeaturedVariant
          ? 'border-[#6D4AFF]/25 shadow-card hover:shadow-elevated hover:-translate-y-1'
          : 'border-[#E5E7EB] shadow-soft hover:shadow-card hover:-translate-y-0.5'
      }`}
    >
      <div
        className={`relative ${
          isFeaturedVariant ? 'aspect-[16/11]' : 'aspect-[16/10]'
        } bg-[#F8FAFC] overflow-hidden shrink-0`}
      >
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
            className="absolute inset-0 bg-gradient-to-t from-[#111827]/65 via-transparent to-[#111827]/20 pointer-events-none"
          />
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pr-12">
          {rank && isTrendingVariant && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full bg-[#111827] text-white shadow-sm">
              <Flame className="w-3 h-3 text-[#F59E0B]" />#{rank}
            </span>
          )}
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

        <WishlistHeartButton
          wishlisted={wishlisted}
          onClick={onToggleWishlist ? () => onToggleWishlist(event._id) : null}
          className="absolute top-3 right-3"
        />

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
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#64748B]">
            <p className="flex items-center gap-1.5 line-clamp-1 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#6D4AFF]" />
              <span className="truncate">
                {event.venueName}, {event.city}
              </span>
            </p>
            {isSoldOut ? (
              <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold shrink-0">
                Sold Out
              </span>
            ) : isLowAvailability ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#B45309] font-semibold shrink-0 text-[11px]">
                Only {event.availableSeats} left
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#64748B] shrink-0 text-[11px]">
                <Ticket className="w-3.5 h-3.5 text-[#6D4AFF]" />
                {event.availableSeats} left
              </span>
            )}
          </div>

          <Link
            to={`/events/${event._id}`}
            className="block text-base sm:text-[17px] font-bold text-[#111827] group-hover:text-[#6D4AFF] transition-colors line-clamp-2 min-h-[2.75rem] leading-snug focus:outline-none focus:underline"
          >
            {event.title}
          </Link>

          {isFeaturedVariant && event.description && (
            <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
              {event.description}
            </p>
          )}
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
              {resolvedCtaLabel}
            </button>
          ) : (
            <Link
              to={`/events/${event._id}`}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38F2] active:scale-[0.98] text-white text-xs font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/40 focus:ring-offset-2"
            >
              {resolvedCtaLabel}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Adaptive Collection Grid eliminating orphan empty space:
 * - 1 event -> full-width horizontal editorial spotlight card
 * - 2 events -> balanced 2-column grid (uses cardVariantTwo or horizontal/featured)
 * - 3 events -> balanced 3-column grid
 * - 4+ events -> balanced grid
 */
export function AdaptiveEventCollection({
  events = [],
  wishlistedIds,
  onToggleWishlist,
  badgeExtraFn = null,
  twoColVariant = 'featured',
  defaultVariant = 'standard',
  eagerFirst = false,
  fallback = null
}) {
  if (!events || events.length === 0) {
    return fallback || null;
  }

  if (events.length === 1) {
    const single = events[0];
    return (
      <EventCard
        event={single}
        variant="spotlight"
        eagerImage={eagerFirst}
        wishlisted={wishlistedIds?.has(single._id)}
        onToggleWishlist={onToggleWishlist}
        badgeExtra={badgeExtraFn ? badgeExtraFn(single, 0) : null}
      />
    );
  }

  if (events.length === 2) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {events.map((ev, idx) => (
          <EventCard
            key={ev._id}
            event={ev}
            variant={twoColVariant}
            eagerImage={eagerFirst}
            wishlisted={wishlistedIds?.has(ev._id)}
            onToggleWishlist={onToggleWishlist}
            badgeExtra={badgeExtraFn ? badgeExtraFn(ev, idx) : null}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={getResponsiveEventGridClass(events.length)}>
      {events.map((ev, idx) => (
        <EventCard
          key={ev._id}
          event={ev}
          variant={defaultVariant}
          rank={defaultVariant === 'trending' ? idx + 1 : null}
          eagerImage={eagerFirst && idx < 3}
          wishlisted={wishlistedIds?.has(ev._id)}
          onToggleWishlist={onToggleWishlist}
          badgeExtra={badgeExtraFn ? badgeExtraFn(ev, idx) : null}
        />
      ))}
    </div>
  );
}

export function CuratedEmptyAlternative({ title, description, ctaTo = '/events', ctaLabel = 'Explore Upcoming Events' }) {
  return (
    <div className="rounded-3xl border border-[#E5E7EB] bg-[#F8FAFC] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-[#F3F1FF] text-[#6D4AFF] flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-base text-[#111827]">{title}</h3>
          <p className="text-sm text-[#64748B] mt-0.5">{description}</p>
        </div>
      </div>
      <Link
        to={ctaTo}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:border-[#6D4AFF] hover:text-[#6D4AFF] transition-colors shrink-0 shadow-sm"
      >
        {ctaLabel} <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
