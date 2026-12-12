import AuditLog from '../models/AuditLog.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import Notification from '../models/Notification.js';
import OrganizerApplication from '../models/OrganizerApplication.js';
import Payment from '../models/Payment.js';
import PlatformSetting from '../models/PlatformSetting.js';
import Refund from '../models/Refund.js';
import User from '../models/User.js';
import { ORGANIZER_APPLICATION_STATUS, ROLES, USER_STATUS } from '../constants/roles.js';
import { BOOKING_STATUS, NOTIFICATION_TYPES, REFUND_STATUS } from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/crypto.js';
import { toCsv } from '../utils/csv.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { createNotification } from './notification.service.js';

export async function getAdminOverview() {
  const [
    totalUsers,
    totalOrganizers,
    totalEvents,
    totalBookings,
    confirmedAgg,
    cancelledBookings,
    refundsAgg,
    monthlyRevenueAgg,
    popularEvents
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: ROLES.ORGANIZER }),
    Event.countDocuments({}),
    Booking.countDocuments({}),
    Booking.aggregate([
      { $match: { status: BOOKING_STATUS.CONFIRMED } },
      {
        $group: {
          _id: null,
          confirmedTickets: { $sum: '$quantity' },
          grossBookingValue: { $sum: '$totalAmount' }
        }
      }
    ]),
    Booking.countDocuments({
      status: { $in: [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REFUND_PENDING, BOOKING_STATUS.REFUNDED] }
    }),
    Refund.aggregate([
      { $match: { status: REFUND_STATUS.PROCESSED } },
      { $group: { _id: null, totalRefunds: { $sum: '$amount' } } }
    ]),
    Booking.aggregate([
      { $match: { status: BOOKING_STATUS.CONFIRMED } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          bookings: { $sum: 1 },
          tickets: { $sum: '$quantity' }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 12 }
    ]),
    Event.find({})
      .select('title eventCode city ticketPrice totalCapacity availableSeats bookingCount status')
      .sort({ bookingCount: -1 })
      .limit(6)
      .lean()
  ]);

  return {
    kpis: {
      totalUsers,
      totalOrganizers,
      totalEvents,
      totalBookings,
      confirmedTickets: confirmedAgg[0]?.confirmedTickets || 0,
      cancelledBookings,
      grossBookingValue: confirmedAgg[0]?.grossBookingValue || 0,
      totalRefunds: refundsAgg[0]?.totalRefunds || 0
    },
    monthlyRevenue: monthlyRevenueAgg.map((m) => ({
      month: m._id,
      revenue: m.revenue,
      bookings: m.bookings,
      tickets: m.tickets
    })),
    popularEvents
  };
}

export async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 100 });
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.status) filter.status = query.status;
  if (query.q) {
    const term = escapeRegex(query.q);
    filter.$or = [{ name: { $regex: term, $options: 'i' } }, { email: { $regex: term, $options: 'i' } }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);
  return { users, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function updateUserStatus(userId, status, adminUser, ipAddress = '') {
  if (userId === adminUser._id.toString() && status === USER_STATUS.SUSPENDED) {
    throw new ApiError(400, 'Admin cannot suspend their own account', ERROR_CODES.VALIDATION_ERROR);
  }
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: { status, ...(status === USER_STATUS.SUSPENDED ? { refreshTokenHash: null } : {}) },
      ...(status === USER_STATUS.SUSPENDED ? { $inc: { tokenVersion: 1 } } : {})
    },
    { returnDocument: 'after' }
  );
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }

  await AuditLog.create({
    actor: adminUser._id,
    action: `USER_STATUS_${status}`,
    targetType: 'User',
    targetId: user._id.toString(),
    details: { email: user.email, status },
    ipAddress
  });

  return user.toJSON();
}

export async function listOrganizerApplications(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  return OrganizerApplication.find(filter)
    .populate('user', 'name email role status')
    .sort({ createdAt: -1 })
    .lean();
}

export async function reviewOrganizerApplication(applicationId, { status, rejectionReason }, adminUser, ipAddress = '') {
  const appDoc = await OrganizerApplication.findById(applicationId);
  if (!appDoc) {
    throw new ApiError(404, 'Organizer application not found', ERROR_CODES.NOT_FOUND);
  }
  if (appDoc.status !== ORGANIZER_APPLICATION_STATUS.PENDING) {
    throw new ApiError(409, 'Application has already been reviewed', ERROR_CODES.CONFLICT);
  }

  appDoc.status = status;
  appDoc.reviewedBy = adminUser._id;
  appDoc.reviewedAt = new Date();
  if (rejectionReason) appDoc.rejectionReason = rejectionReason;
  await appDoc.save();

  if (status === ORGANIZER_APPLICATION_STATUS.APPROVED) {
    await User.findByIdAndUpdate(appDoc.user, {
      $set: {
        role: ROLES.ORGANIZER,
        organizationName: appDoc.organizationName
      }
    });

    await createNotification({
      userId: appDoc.user,
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Organizer Application Approved',
      message: `Congratulations! Your organizer application for ${appDoc.organizationName} has been approved.`,
      link: '/organizer'
    });
  } else {
    await createNotification({
      userId: appDoc.user,
      type: NOTIFICATION_TYPES.SYSTEM,
      title: 'Organizer Application Update',
      message: rejectionReason || 'Your organizer application was not approved at this time.',
      link: '/dashboard/profile'
    });
  }

  await AuditLog.create({
    actor: adminUser._id,
    action: `ORGANIZER_APPLICATION_${status}`,
    targetType: 'OrganizerApplication',
    targetId: appDoc._id.toString(),
    details: { userId: appDoc.user.toString(), organizationName: appDoc.organizationName },
    ipAddress
  });

  return appDoc;
}

export async function listAllEvents(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 100 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.q) {
    const term = escapeRegex(query.q);
    filter.$or = [
      { title: { $regex: term, $options: 'i' } },
      { eventCode: { $regex: term, $options: 'i' } },
      { city: { $regex: term, $options: 'i' } }
    ];
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name slug')
      .populate('organizer', 'name email organizationName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter)
  ]);
  return { events, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function updateEventFlags(eventId, flags, adminUser) {
  const allowed = {};
  if (flags.isFeatured !== undefined) allowed.isFeatured = Boolean(flags.isFeatured);
  if (flags.isTrending !== undefined) allowed.isTrending = Boolean(flags.isTrending);
  if (flags.status !== undefined) allowed.status = flags.status;

  const event = await Event.findByIdAndUpdate(eventId, { $set: allowed }, { returnDocument: 'after' });
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  await AuditLog.create({
    actor: adminUser._id,
    action: 'UPDATE_EVENT_FLAGS',
    targetType: 'Event',
    targetId: event._id.toString(),
    details: allowed
  });

  return event;
}

export async function listAllBookings(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 100 });
  const filter = {};
  if (query.status) filter.status = query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email')
      .populate('event', 'title eventCode startDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter)
  ]);

  return { bookings, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function listAllPayments(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 100 });
  const filter = {};
  if (query.status) filter.status = query.status;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate('user', 'name email')
      .populate('event', 'title eventCode')
      .populate('booking', 'bookingReference status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments(filter)
  ]);

  return { payments, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function listAllRefunds(query = {}) {
  const filter = {};
  if (query.status) filter.status = query.status;
  return Refund.find(filter)
    .populate('user', 'name email')
    .populate('booking', 'bookingReference totalAmount status')
    .sort({ createdAt: -1 })
    .lean();
}

export async function broadcastNotification({ title, message, targetRole }, adminUser) {
  const userFilter = { status: USER_STATUS.ACTIVE };
  if (targetRole) userFilter.role = targetRole;

  const users = await User.find(userFilter).select('_id').lean();
  if (users.length === 0) return { sentCount: 0 };

  await Notification.insertMany(
    users.map((u) => ({
      user: u._id,
      type: NOTIFICATION_TYPES.SYSTEM,
      title,
      message,
      link: '/dashboard/notifications'
    }))
  );

  await AuditLog.create({
    actor: adminUser._id,
    action: 'BROADCAST_NOTIFICATION',
    targetType: 'Notification',
    details: { title, recipientCount: users.length, targetRole: targetRole || 'ALL' }
  });

  return { sentCount: users.length };
}

export async function getAdminReports({ format } = {}) {
  const rows = await Event.aggregate([
    {
      $lookup: {
        from: 'bookings',
        localField: '_id',
        foreignField: 'event',
        as: 'bookings'
      }
    },
    {
      $project: {
        eventCode: 1,
        title: 1,
        city: 1,
        ticketPrice: 1,
        totalCapacity: 1,
        availableSeats: 1,
        confirmedRevenue: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: '$bookings',
                  as: 'b',
                  cond: { $eq: ['$$b.status', BOOKING_STATUS.CONFIRMED] }
                }
              },
              as: 'cb',
              in: '$$cb.totalAmount'
            }
          }
        },
        ticketsSold: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: '$bookings',
                  as: 'b',
                  cond: { $eq: ['$$b.status', BOOKING_STATUS.CONFIRMED] }
                }
              },
              as: 'cb',
              in: '$$cb.quantity'
            }
          }
        }
      }
    },
    { $sort: { confirmedRevenue: -1 } }
  ]);

  if (format === 'csv') {
    const headers = [
      { label: 'Event Code', key: 'eventCode' },
      { label: 'Title', key: 'title' },
      { label: 'City', key: 'city' },
      { label: 'Ticket Price', key: 'ticketPrice' },
      { label: 'Capacity', key: 'totalCapacity' },
      { label: 'Available Seats', key: 'availableSeats' },
      { label: 'Tickets Sold', key: 'ticketsSold' },
      { label: 'Confirmed Revenue', key: 'confirmedRevenue' }
    ];
    return toCsv(headers, rows);
  }

  return rows;
}

export async function getPlatformSettings() {
  let settings = await PlatformSetting.findOne({ key: 'GLOBAL' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'GLOBAL' });
  }
  return settings;
}

export async function updatePlatformSettings(updates, adminUser) {
  const settings = await PlatformSetting.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $set: updates },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  await AuditLog.create({
    actor: adminUser._id,
    action: 'UPDATE_PLATFORM_SETTINGS',
    targetType: 'PlatformSetting',
    targetId: settings._id.toString(),
    details: updates
  });

  return settings;
}

export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const [logs, total] = await Promise.all([
    AuditLog.find({})
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments({})
  ]);
  return { logs, meta: buildPaginationMeta({ page, limit, total }) };
}
