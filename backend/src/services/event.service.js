import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Category from '../models/Category.js';
import { ROLES } from '../constants/roles.js';
import { EVENT_STATUS } from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/crypto.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

function normalizeTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  return String(tags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

async function assertEventOwnership(event, actor) {
  if (!actor) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }
  if (actor.role === ROLES.ADMIN) return;
  if (event.organizer.toString() !== actor._id.toString()) {
    throw new ApiError(403, 'You do not have permission to modify this event', ERROR_CODES.FORBIDDEN);
  }
}

export async function createEvent(payload, actor, bannerFileResult = null) {
  const normalizedCode = payload.eventCode.toUpperCase().trim();
  const existingCode = await Event.findOne({ eventCode: normalizedCode });
  if (existingCode) {
    throw new ApiError(409, 'An event with this event code already exists', ERROR_CODES.DUPLICATE_EVENT_CODE);
  }

  const category = await Category.findById(payload.category);
  if (!category) {
    throw new ApiError(404, 'Event category not found', ERROR_CODES.NOT_FOUND);
  }

  const eventData = {
    ...payload,
    eventCode: normalizedCode,
    organizer: actor._id,
    availableSeats: payload.totalCapacity,
    tags: normalizeTags(payload.tags),
    isFeatured: actor.role === ROLES.ADMIN ? Boolean(payload.isFeatured) : false,
    isTrending: actor.role === ROLES.ADMIN ? Boolean(payload.isTrending) : false
  };

  if (bannerFileResult) {
    eventData.bannerUrl = bannerFileResult.url;
    eventData.bannerPublicId = bannerFileResult.publicId;
  }

  const event = await Event.create(eventData);
  return event.populate(['category', { path: 'organizer', select: 'name organizationName avatarUrl' }]);
}

export async function listAndSearchEvents(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 100 });
  const now = new Date();
  const filter = {};

  // Public discovery defaults to upcoming PUBLISHED events unless overridden
  filter.status = query.status || EVENT_STATUS.PUBLISHED;

  const includePast = query.includePast === 'true';
  if (!includePast && !query.startDate && !query.endDate) {
    filter.startDate = { $gte: now };
  }

  if (query.weekend === 'true' && !query.startDate && !query.endDate) {
    const day = now.getDay(); // 0=Sun..6=Sat
    const daysUntilFri = day === 0 ? 0 : day === 5 || day === 6 ? 0 : 5 - day;
    const weekendStart =
      day === 0 || day === 6
        ? now
        : (() => {
            const fri = new Date(now);
            fri.setDate(now.getDate() + daysUntilFri);
            fri.setHours(17, 0, 0, 0);
            return fri > now ? fri : now;
          })();
    const daysUntilSun = day === 0 ? 0 : 7 - day;
    const weekendEnd = new Date(now);
    weekendEnd.setDate(now.getDate() + daysUntilSun);
    weekendEnd.setHours(23, 59, 59, 999);
    filter.startDate = { $gte: weekendStart, $lte: weekendEnd };
  }

  if (query.startDate || query.endDate) {
    filter.startDate = {};
    if (query.startDate) {
      const from = new Date(query.startDate);
      if (!Number.isNaN(from.getTime())) {
        filter.startDate.$gte = from;
      }
    }
    if (query.endDate) {
      const to = new Date(query.endDate);
      if (!Number.isNaN(to.getTime())) {
        filter.startDate.$lte = to;
      }
    }
  }

  if (query.category) {
    if (mongoose.Types.ObjectId.isValid(query.category)) {
      filter.category = query.category;
    } else {
      const cat = await Category.findOne({ slug: String(query.category).toLowerCase() });
      if (cat) {
        filter.category = cat._id;
      } else {
        return { events: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
      }
    }
  }

  if (query.city) {
    filter.city = { $regex: escapeRegex(query.city), $options: 'i' };
  }

  if (query.venue) {
    const venueRegex = { $regex: escapeRegex(query.venue), $options: 'i' };
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [{ venueName: venueRegex }, { venueAddress: venueRegex }, { city: venueRegex }]
    });
  }

  if (query.pricing === 'free') {
    filter.ticketPrice = 0;
  } else if (query.pricing === 'paid') {
    filter.ticketPrice = { $gt: 0 };
  } else if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filter.ticketPrice.$gte = Number(query.minPrice);
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filter.ticketPrice.$lte = Number(query.maxPrice);
    }
  }

  if (query.featured === 'true') {
    filter.isFeatured = true;
  }
  if (query.trending === 'true') {
    filter.isTrending = true;
  }
  if (query.soldOut === 'true') {
    filter.availableSeats = 0;
  } else if (query.availableOnly === 'true') {
    filter.availableSeats = { $gt: 0 };
  }

  if (query.q) {
    const term = escapeRegex(query.q.trim());
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { title: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { venueName: { $regex: term, $options: 'i' } },
        { city: { $regex: term, $options: 'i' } },
        { eventCode: { $regex: term, $options: 'i' } }
      ]
    });
  }

  if (query.lat && query.lng) {
    const lat = Number(query.lat);
    const lng = Number(query.lng);
    const radiusKm = Number(query.radiusKm || 50);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(radiusKm)) {
      filter.location = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radiusKm / 6378.1]
        }
      };
    }
  }

  let sortOption = { startDate: 1 };
  switch (query.sort) {
    case 'price_asc':
      sortOption = { ticketPrice: 1, startDate: 1 };
      break;
    case 'price_desc':
      sortOption = { ticketPrice: -1, startDate: 1 };
      break;
    case 'popular':
      sortOption = { bookingCount: -1, startDate: 1 };
      break;
    case 'newest':
      sortOption = { createdAt: -1 };
      break;
    default:
      sortOption = { startDate: 1 };
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name slug color icon')
      .populate('organizer', 'name organizationName avatarUrl')
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter)
  ]);

  return {
    events,
    meta: buildPaginationMeta({ page, limit, total })
  };
}

export async function getPublicDiscoveryStats() {
  const now = new Date();
  const baseFilter = { status: EVENT_STATUS.PUBLISHED, startDate: { $gte: now } };

  const [upcomingEvents, activeCategories, cityCounts] = await Promise.all([
    Event.countDocuments(baseFilter),
    Category.countDocuments({ isActive: true }),
    Event.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } }
    ])
  ]);

  return {
    upcomingEvents,
    activeCategories,
    citiesCount: cityCounts.length,
    topCities: cityCounts.slice(0, 10).map((item) => ({
      city: item._id,
      count: item.count
    }))
  };
}

export async function getFeaturedEvents(limit = 6) {
  return Event.find({
    status: EVENT_STATUS.PUBLISHED,
    isFeatured: true,
    startDate: { $gte: new Date() }
  })
    .populate('category', 'name slug color icon')
    .populate('organizer', 'name organizationName avatarUrl')
    .sort({ startDate: 1 })
    .limit(limit)
    .lean();
}

export async function getTrendingEvents(limit = 6) {
  return Event.find({
    status: EVENT_STATUS.PUBLISHED,
    startDate: { $gte: new Date() }
  })
    .populate('category', 'name slug color icon')
    .populate('organizer', 'name organizationName avatarUrl')
    .sort({ isTrending: -1, bookingCount: -1, startDate: 1 })
    .limit(limit)
    .lean();
}

export async function getEventById(eventId) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const event = await Event.findById(eventId)
    .populate('category', 'name slug color icon')
    .populate('organizer', 'name organizationName avatarUrl bio');

  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }
  return event;
}

export async function getSimilarEvents(eventId, limit = 4) {
  const baseEvent = await Event.findById(eventId).lean();
  if (!baseEvent) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  return Event.find({
    _id: { $ne: baseEvent._id },
    status: EVENT_STATUS.PUBLISHED,
    startDate: { $gte: new Date() },
    $or: [{ category: baseEvent.category }, { city: baseEvent.city }]
  })
    .populate('category', 'name slug color icon')
    .sort({ bookingCount: -1, startDate: 1 })
    .limit(limit)
    .lean();
}

export async function updateEvent(eventId, updates, actor, bannerFileResult = null) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  await assertEventOwnership(event, actor);

  if (updates.eventCode) {
    const normalizedCode = updates.eventCode.toUpperCase().trim();
    if (normalizedCode !== event.eventCode) {
      const conflict = await Event.findOne({
        eventCode: normalizedCode,
        _id: { $ne: event._id }
      });
      if (conflict) {
        throw new ApiError(
          409,
          'An event with this event code already exists',
          ERROR_CODES.DUPLICATE_EVENT_CODE
        );
      }
      updates.eventCode = normalizedCode;
    }
  }

  if (updates.category) {
    const cat = await Category.findById(updates.category);
    if (!cat) {
      throw new ApiError(404, 'Event category not found', ERROR_CODES.NOT_FOUND);
    }
  }

  const nextStart = updates.startDate ? new Date(updates.startDate) : event.startDate;
  const nextEnd = updates.endDate ? new Date(updates.endDate) : event.endDate;
  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'End date must be after start date', ERROR_CODES.VALIDATION_ERROR);
  }

  if (actor.role !== ROLES.ADMIN) {
    delete updates.isFeatured;
    delete updates.isTrending;
  }

  if (updates.tags !== undefined) {
    updates.tags = normalizeTags(updates.tags);
  }

  if (bannerFileResult) {
    updates.bannerUrl = bannerFileResult.url;
    updates.bannerPublicId = bannerFileResult.publicId;
  }

  Object.assign(event, updates);
  await event.save();
  return event.populate(['category', { path: 'organizer', select: 'name organizationName avatarUrl' }]);
}

export async function deleteEvent(eventId, actor) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  await assertEventOwnership(event, actor);

  // Check if confirmed bookings exist (dynamic import avoids circular load before Booking exists)
  const BookingModel = mongoose.models.Booking;
  if (BookingModel) {
    const activeBookingCount = await BookingModel.countDocuments({
      event: event._id,
      status: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] }
    });
    if (activeBookingCount > 0) {
      throw new ApiError(
        409,
        'Cannot delete an event with active or pending bookings. Cancel the event instead.',
        ERROR_CODES.CONFLICT
      );
    }
  }

  await Event.deleteOne({ _id: event._id });
  return { deleted: true, _id: event._id };
}

export async function addSeatsToEvent(eventId, seatsToAdd, actor) {
  const existing = await Event.findById(eventId);
  if (!existing) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  await assertEventOwnership(existing, actor);

  const updated = await Event.findByIdAndUpdate(
    eventId,
    {
      $inc: {
        totalCapacity: seatsToAdd,
        availableSeats: seatsToAdd
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).populate(['category', { path: 'organizer', select: 'name organizationName avatarUrl' }]);

  return updated;
}
