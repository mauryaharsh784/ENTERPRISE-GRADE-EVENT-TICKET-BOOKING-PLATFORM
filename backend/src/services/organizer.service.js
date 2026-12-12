import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import Coupon from '../models/Coupon.js';
import { ROLES } from '../constants/roles.js';
import { BOOKING_STATUS, EVENT_STATUS } from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { toCsv } from '../utils/csv.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export async function getOrganizerOverview(organizerId) {
  const events = await Event.find({ organizer: organizerId }).lean();
  const eventIds = events.map((e) => e._id);
  const now = new Date();

  const totalEvents = events.length;
  const upcomingEvents = events.filter(
    (e) => e.status === EVENT_STATUS.PUBLISHED && new Date(e.startDate) >= now
  ).length;
  const availableTickets = events.reduce((sum, e) => sum + (e.availableSeats || 0), 0);

  const [confirmedStats, trendAgg, eventPerf] = await Promise.all([
    Booking.aggregate([
      {
        $match: {
          event: { $in: eventIds },
          status: BOOKING_STATUS.CONFIRMED
        }
      },
      {
        $group: {
          _id: null,
          totalTicketsSold: { $sum: '$quantity' },
          totalRevenue: { $sum: '$totalAmount' },
          totalConfirmedBookings: { $sum: 1 }
        }
      }
    ]),
    Booking.aggregate([
      {
        $match: {
          event: { $in: eventIds },
          status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.PENDING_PAYMENT] }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          bookings: { $sum: 1 },
          tickets: { $sum: '$quantity' },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$status', BOOKING_STATUS.CONFIRMED] }, '$totalAmount', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]),
    Event.find({ organizer: organizerId })
      .select('title eventCode totalCapacity availableSeats bookingCount ticketPrice startDate status')
      .sort({ bookingCount: -1 })
      .limit(10)
      .lean()
  ]);

  const summary = confirmedStats[0] || {
    totalTicketsSold: 0,
    totalRevenue: 0,
    totalConfirmedBookings: 0
  };

  return {
    kpis: {
      totalEvents,
      upcomingEvents,
      totalTicketsSold: summary.totalTicketsSold,
      availableTickets,
      totalRevenue: summary.totalRevenue,
      totalConfirmedBookings: summary.totalConfirmedBookings
    },
    bookingTrends: trendAgg.map((t) => ({
      date: t._id,
      bookings: t.bookings,
      tickets: t.tickets,
      revenue: t.revenue
    })),
    eventPerformance: eventPerf.map((ev) => ({
      _id: ev._id,
      title: ev.title,
      eventCode: ev.eventCode,
      sold: ev.totalCapacity - ev.availableSeats,
      available: ev.availableSeats,
      capacity: ev.totalCapacity,
      estimatedRevenue: ev.bookingCount * ev.ticketPrice,
      status: ev.status
    }))
  };
}

export async function getOrganizerEvents(organizerId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });
  const filter = { organizer: organizerId };
  if (query.status) filter.status = query.status;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name slug color')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter)
  ]);

  return { events, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function getOrganizerBookings(organizerId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const ownEvents = await Event.find({ organizer: organizerId }).select('_id').lean();
  const eventIds = ownEvents.map((e) => e._id);

  const filter = { event: { $in: eventIds } };
  if (query.eventId) {
    if (!eventIds.some((id) => id.toString() === query.eventId)) {
      throw new ApiError(403, 'You cannot access bookings for this event', ERROR_CODES.FORBIDDEN);
    }
    filter.event = query.eventId;
  }
  if (query.status) filter.status = query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('event', 'title eventCode startDate')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter)
  ]);

  return { bookings, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function getEventAttendees(eventId, actor) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }
  if (actor.role !== ROLES.ADMIN && event.organizer.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'You do not have permission to view attendees for this event', ERROR_CODES.FORBIDDEN);
  }

  const bookings = await Booking.find({
    event: event._id,
    status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.PENDING_PAYMENT] }
  })
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 })
    .lean();

  return bookings.map((b) => ({
    bookingId: b._id,
    bookingReference: b.bookingReference,
    attendeeName: b.user?.name || 'Guest',
    attendeeEmail: b.user?.email || '',
    attendeePhone: b.user?.phone || '',
    quantity: b.quantity,
    totalAmount: b.totalAmount,
    status: b.status,
    paymentStatus: b.paymentStatus,
    bookedAt: b.createdAt
  }));
}

export async function exportEventAttendeesCsv(eventId, actor) {
  const attendees = await getEventAttendees(eventId, actor);
  const headers = [
    { label: 'Booking Reference', key: 'bookingReference' },
    { label: 'Attendee Name', key: 'attendeeName' },
    { label: 'Attendee Email', key: 'attendeeEmail' },
    { label: 'Phone', key: 'attendeePhone' },
    { label: 'Tickets', key: 'quantity' },
    { label: 'Total Amount', key: 'totalAmount' },
    { label: 'Booking Status', key: 'status' },
    { label: 'Payment Status', key: 'paymentStatus' },
    { label: 'Booked At', accessor: (r) => new Date(r.bookedAt).toISOString() }
  ];
  return toCsv(headers, attendees);
}

export async function getOrganizerRevenueReport(organizerId) {
  const events = await Event.find({ organizer: organizerId }).lean();
  const rows = await Promise.all(
    events.map(async (ev) => {
      const stats = await Booking.aggregate([
        { $match: { event: ev._id, status: BOOKING_STATUS.CONFIRMED } },
        {
          $group: {
            _id: null,
            ticketsSold: { $sum: '$quantity' },
            grossRevenue: { $sum: '$totalAmount' }
          }
        }
      ]);
      return {
        eventId: ev._id,
        eventCode: ev.eventCode,
        title: ev.title,
        startDate: ev.startDate,
        ticketPrice: ev.ticketPrice,
        totalCapacity: ev.totalCapacity,
        availableSeats: ev.availableSeats,
        ticketsSold: stats[0]?.ticketsSold || 0,
        grossRevenue: stats[0]?.grossRevenue || 0
      };
    })
  );
  return rows;
}

export async function createOrganizerCoupon(organizerId, payload) {
  if (payload.event) {
    const event = await Event.findById(payload.event);
    if (!event || event.organizer.toString() !== organizerId.toString()) {
      throw new ApiError(403, 'You can only attach coupons to your own events', ERROR_CODES.FORBIDDEN);
    }
  }
  return Coupon.create({ ...payload, createdBy: organizerId });
}

export async function listOrganizerCoupons(organizerId) {
  return Coupon.find({ createdBy: organizerId })
    .populate('event', 'title eventCode')
    .sort({ createdAt: -1 })
    .lean();
}
