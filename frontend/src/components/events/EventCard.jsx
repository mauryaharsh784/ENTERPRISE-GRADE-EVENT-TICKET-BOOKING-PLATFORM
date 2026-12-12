import { Calendar, Heart, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatDateOnly } from '../../utils/formatters';
import { Badge } from '../ui/Primitives';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80';

export function EventCard({ event, wishlisted = false, onToggleWishlist }) {
  const isSoldOut = event.availableSeats === 0;

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-soft hover:shadow-card transition-all duration-200 flex flex-col">
      <div className="relative aspect-[16/10] bg-[#F8FAFC] overflow-hidden">
        <Link to={`/events/${event._id}`} className="block w-full h-full">
          <img
            src={event.bannerUrl || FALLBACK_BANNER}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {event.category?.name && (
            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-white/95 text-[#111827] border border-[#E5E7EB] shadow-sm">
              {event.category.name}
            </span>
          )}
          {event.isFeatured && <Badge tone="primary">Featured</Badge>}
          {isSoldOut && <Badge tone="error">Sold Out</Badge>}
        </div>
        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(event._id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#E5E7EB] flex items-center justify-center text-[#64748B] hover:text-[#DC2626] shadow-sm transition-colors"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
          </button>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6D4AFF]">
            <Calendar className="w-3.5 h-3.5" />
            <span>{formatDateOnly(event.startDate)}</span>
            <span className="text-[#CBD5E1]">•</span>
            <span className="text-[#64748B] font-normal">{event.eventCode}</span>
          </div>

          <Link
            to={`/events/${event._id}`}
            className="block text-base font-semibold text-[#111827] group-hover:text-[#6D4AFF] transition-colors line-clamp-2"
          >
            {event.title}
          </Link>

          <p className="text-xs text-[#64748B] flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>
              {event.venueName}, {event.city}
            </span>
          </p>
        </div>

        <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#64748B]">Ticket</p>
            <p className="text-base font-bold text-[#111827]">
              {formatCurrency(event.ticketPrice, event.currency)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#64748B] flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5" />
              {event.availableSeats} left
            </span>
            <Link
              to={`/events/${event._id}`}
              className="px-3.5 py-1.5 rounded-xl bg-[#F8FAFC] hover:bg-[#6D4AFF] text-[#111827] hover:text-white border border-[#E5E7EB] hover:border-[#6D4AFF] text-xs font-semibold transition-colors"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
