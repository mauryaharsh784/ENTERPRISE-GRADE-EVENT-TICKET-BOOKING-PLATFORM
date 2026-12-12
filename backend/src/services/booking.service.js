import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Coupon from '../models/Coupon.js';
import Event from '../models/Event.js';
import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Ticket from '../models/Ticket.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import {
  BOOKING_STATUS,
  EVENT_STATUS,
  NOTIFICATION_TYPES,
  PAYMENT_STATUS,
  REFUND_STATUS,
  TICKET_STATUS
} from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { generateOpaqueToken } from '../utils/crypto.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';
import { validateAndCalculateCoupon } from './coupon.service.js';
import { sendBookingCancellationEmail, sendBookingConfirmationEmail } from './email.service.js';
import { createNotification } from './notification.service.js';
import { issueTicketsForBooking } from './ticket.service.js';

function generateBookingReference() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `EVT-BK-${datePart}-${generateOpaqueToken(3).toUpperCase()}`;
}

export async function createBooking({ eventId, user, quantity, couponCode, idempotencyKey }) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }

  if (idempotencyKey) {
    const existing = await Booking.findOne({ user: user._id, idempotencyKey }).populate(
      'event',
      'title eventCode startDate endDate venueName city bannerUrl ticketPrice'
    );
    if (existing) {
      return { booking: existing, idempotentReplay: true };
    }
  }

  const eventSnapshot = await Event.findById(eventId);
  if (!eventSnapshot) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  const now = new Date();
  if (eventSnapshot.status !== EVENT_STATUS.PUBLISHED) {
    throw new ApiError(409, 'This event is not open for booking', ERROR_CODES.EVENT_NOT_BOOKABLE);
  }
  if (eventSnapshot.startDate <= now) {
    throw new ApiError(409, 'Past events cannot be booked', ERROR_CODES.EVENT_NOT_BOOKABLE);
  }
  if (eventSnapshot.availableSeats < quantity) {
    throw new ApiError(
      409,
      eventSnapshot.availableSeats === 0
        ? 'Event is sold out'
        : `Only ${eventSnapshot.availableSeats} seat(s) remaining`,
      ERROR_CODES.INSUFFICIENT_SEATS
    );
  }

  const ticketPriceSnapshot = eventSnapshot.ticketPrice;
  const subtotalAmount = ticketPriceSnapshot * quantity;
  const { coupon, discountAmount } = await validateAndCalculateCoupon({
    code: couponCode,
    eventId,
    subtotalAmount
  });
  const totalAmount = Math.max(0, subtotalAmount - discountAmount);
  const isFree = totalAmount === 0;

  let createdBooking;

  await runInTransaction(async (session) => {
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: EVENT_STATUS.PUBLISHED,
        startDate: { $gt: new Date() },
        availableSeats: { $gte: quantity }
      },
      {
        $inc: {
          availableSeats: -quantity,
          ...(isFree ? { bookingCount: quantity } : {})
        }
      },
      { returnDocument: 'after', session }
    );

    if (!updatedEvent) {
      throw new ApiError(409, 'Insufficient seats available for this event', ERROR_CODES.INSUFFICIENT_SEATS);
    }

    try {
      const bookingDocs = await Booking.create(
        [
          {
            bookingReference: generateBookingReference(),
            user: user._id,
            event: eventId,
            quantity,
            ticketPriceSnapshot,
            subtotalAmount,
            discountAmount,
            totalAmount,
            coupon: coupon ? coupon._id : null,
            couponCode: coupon ? coupon.code : '',
            status: isFree ? BOOKING_STATUS.CONFIRMED : BOOKING_STATUS.PENDING_PAYMENT,
            paymentStatus: isFree ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
            idempotencyKey: idempotencyKey || undefined,
            confirmedAt: isFree ? new Date() : null,
            expiresAt: isFree
              ? null
              : new Date(Date.now() + env.bookingReservationMinutes * 60 * 1000)
          }
        ],
        session ? { session } : {}
      );

      createdBooking = bookingDocs[0];

      if (coupon) {
        await Coupon.findByIdAndUpdate(
          coupon._id,
          { $inc: { usedCount: 1 } },
          session ? { session } : {}
        );
      }

      if (isFree) {
        await issueTicketsForBooking({ booking: createdBooking, event: updatedEvent, user }, session);
        await createNotification(
          {
            userId: user._id,
            type: NOTIFICATION_TYPES.BOOKING_CONFIRMED,
            title: 'Booking Confirmed',
            message: `Your booking ${createdBooking.bookingReference} for ${updatedEvent.title} is confirmed.`,
            link: `/dashboard/bookings/${createdBooking._id}`,
            metadata: { bookingId: createdBooking._id, eventId: updatedEvent._id }
          },
          session
        );
      }
    } catch (err) {
      // Compensating rollback if running without multi-document transactions
      if (!session) {
        await Event.findByIdAndUpdate(eventId, {
          $inc: {
            availableSeats: quantity,
            ...(isFree ? { bookingCount: -quantity } : {})
          }
        });
      }
      throw err;
    }
  });

  if (isFree) {
    await sendBookingConfirmationEmail(user, createdBooking, eventSnapshot);
  }

  const populated = await Booking.findById(createdBooking._id).populate(
    'event',
    'title eventCode startDate endDate venueName city bannerUrl ticketPrice'
  );

  return { booking: populated, idempotentReplay: false };
}

export async function getMyBookings(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });
  const filter = { user: userId };
  if (query.status) {
    filter.status = query.status;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('event', 'title eventCode startDate endDate venueName city bannerUrl status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter)
  ]);

  return {
    bookings,
    meta: buildPaginationMeta({ page, limit, total })
  };
}

export async function getBookingById(bookingId, actor) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, 'Invalid booking ID', ERROR_CODES.VALIDATION_ERROR);
  }

  const booking = await Booking.findById(bookingId)
    .populate('event')
    .populate('user', 'name email phone');

  if (!booking) {
    throw new ApiError(404, 'Booking not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = booking.user._id.toString() === actor._id.toString();
  const isEventOrganizer =
    booking.event && booking.event.organizer.toString() === actor._id.toString();
  const isAdmin = actor.role === ROLES.ADMIN;

  if (!isOwner && !isEventOrganizer && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to view this booking', ERROR_CODES.FORBIDDEN);
  }

  const [tickets, payment, refund] = await Promise.all([
    Ticket.find({ booking: booking._id }).lean(),
    Payment.findOne({ booking: booking._id }).lean(),
    Refund.findOne({ booking: booking._id }).lean()
  ]);

  return { booking, tickets, payment, refund };
}

export async function cancelBooking(bookingId, actor, reason = '') {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, 'Invalid booking ID', ERROR_CODES.VALIDATION_ERROR);
  }

  const existing = await Booking.findById(bookingId).populate('event');
  if (!existing) {
    throw new ApiError(404, 'Booking not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = existing.user.toString() === actor._id.toString();
  if (!isOwner && actor.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'You can only cancel your own bookings', ERROR_CODES.FORBIDDEN);
  }

  if (
    [
      BOOKING_STATUS.CANCELLED,
      BOOKING_STATUS.REFUND_PENDING,
      BOOKING_STATUS.REFUNDED,
      BOOKING_STATUS.PAYMENT_FAILED
    ].includes(existing.status)
  ) {
    throw new ApiError(409, 'Booking is already cancelled or closed', ERROR_CODES.ALREADY_CANCELLED);
  }

  if (!existing.event || existing.event.startDate <= new Date()) {
    throw new ApiError(
      409,
      'Bookings cannot be cancelled after the event has started',
      ERROR_CODES.EVENT_ALREADY_STARTED
    );
  }

  const needsRefund =
    existing.status === BOOKING_STATUS.CONFIRMED &&
    existing.paymentStatus === PAYMENT_STATUS.PAID &&
    existing.totalAmount > 0;

  const nextStatus = needsRefund ? BOOKING_STATUS.REFUND_PENDING : BOOKING_STATUS.CANCELLED;
  const nextPaymentStatus = needsRefund ? PAYMENT_STATUS.REFUND_PENDING : existing.paymentStatus;
  const wasConfirmed = existing.status === BOOKING_STATUS.CONFIRMED;

  let cancelledBooking;

  await runInTransaction(async (session) => {
    const updated = await Booking.findOneAndUpdate(
      {
        _id: existing._id,
        status: { $in: [BOOKING_STATUS.PENDING_PAYMENT, BOOKING_STATUS.CONFIRMED] },
        seatsRestored: false
      },
      {
        $set: {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          seatsRestored: true,
          cancelledAt: new Date(),
          cancellationReason: reason || ''
        }
      },
      { returnDocument: 'after', session }
    );

    if (!updated) {
      throw new ApiError(409, 'Booking is already cancelled', ERROR_CODES.ALREADY_CANCELLED);
    }

    cancelledBooking = updated;

    await Event.findByIdAndUpdate(
      existing.event._id,
      {
        $inc: {
          availableSeats: existing.quantity,
          ...(wasConfirmed ? { bookingCount: -existing.quantity } : {})
        }
      },
      session ? { session } : {}
    );

    await Ticket.updateMany(
      { booking: existing._id },
      { $set: { status: TICKET_STATUS.CANCELLED } },
      session ? { session } : {}
    );

    if (needsRefund) {
      const paymentDoc = await Payment.findOne({ booking: existing._id }).session(session || null);
      await Refund.create(
        [
          {
            booking: existing._id,
            payment: paymentDoc ? paymentDoc._id : null,
            user: existing.user,
            amount: existing.totalAmount,
            reason: reason || 'Customer cancelled booking',
            status: REFUND_STATUS.PENDING
          }
        ],
        session ? { session } : {}
      );
    }

    await createNotification(
      {
        userId: existing.user,
        type: NOTIFICATION_TYPES.BOOKING_CANCELLED,
        title: needsRefund ? 'Cancellation & Refund Initiated' : 'Booking Cancelled',
        message: `Your booking ${existing.bookingReference} for ${existing.event.title} has been cancelled.`,
        link: `/dashboard/bookings/${existing._id}`,
        metadata: { bookingId: existing._id }
      },
      session
    );
  });

  await sendBookingCancellationEmail(actor, cancelledBooking, existing.event);

  return cancelledBooking;
}

export async function releaseExpiredBookings() {
  const now = new Date();
  const expired = await Booking.find({
    status: BOOKING_STATUS.PENDING_PAYMENT,
    expiresAt: { $lte: now },
    seatsRestored: false
  })
    .limit(50)
    .lean();

  let releasedCount = 0;

  for (const booking of expired) {
    const updated = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: BOOKING_STATUS.PENDING_PAYMENT,
        seatsRestored: false
      },
      {
        $set: {
          status: BOOKING_STATUS.PAYMENT_FAILED,
          paymentStatus: PAYMENT_STATUS.FAILED,
          seatsRestored: true,
          cancellationReason: 'Payment reservation expired'
        }
      },
      { returnDocument: 'after' }
    );

    if (updated) {
      await Event.findByIdAndUpdate(booking.event, {
        $inc: { availableSeats: booking.quantity }
      });
      releasedCount += 1;
    }
  }

  return releasedCount;
}
