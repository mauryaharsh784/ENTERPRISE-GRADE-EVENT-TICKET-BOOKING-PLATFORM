import AuditLog from '../models/AuditLog.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import Payment from '../models/Payment.js';
import Refund from '../models/Refund.js';
import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { createGatewayOrder } from '../config/razorpay.js';
import {
  BOOKING_STATUS,
  NOTIFICATION_TYPES,
  PAYMENT_RECORD_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS
} from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { createHmacSignature, timingSafeCompareHex } from '../utils/crypto.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { runInTransaction } from '../utils/transaction.js';
import { sendBookingConfirmationEmail } from './email.service.js';
import { createNotification } from './notification.service.js';
import { issueTicketsForBooking } from './ticket.service.js';

export async function createPaymentOrder(bookingId, user) {
  const booking = await Booking.findById(bookingId).populate('event', 'title currency');
  if (!booking) {
    throw new ApiError(404, 'Booking not found', ERROR_CODES.NOT_FOUND);
  }
  if (booking.user.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to pay for this booking', ERROR_CODES.FORBIDDEN);
  }
  if (booking.status !== BOOKING_STATUS.PENDING_PAYMENT) {
    throw new ApiError(409, `Booking cannot be paid in status ${booking.status}`, ERROR_CODES.CONFLICT);
  }
  if (booking.expiresAt && booking.expiresAt <= new Date()) {
    throw new ApiError(409, 'Booking payment window has expired', ERROR_CODES.CONFLICT);
  }

  const existingOrder = await Payment.findOne({
    booking: booking._id,
    status: PAYMENT_RECORD_STATUS.CREATED
  });

  if (existingOrder) {
    return {
      razorpayOrderId: existingOrder.razorpayOrderId,
      amountInPaise: existingOrder.amountInPaise,
      currency: existingOrder.currency,
      keyId: env.razorpayKeyId || 'rzp_test_unconfigured',
      bookingId: booking._id,
      bookingReference: booking.bookingReference
    };
  }

  const amountInPaise = Math.round(booking.totalAmount * 100);
  const currency = booking.event?.currency || 'INR';
  const order = await createGatewayOrder({
    amountInPaise,
    currency,
    receipt: booking.bookingReference,
    notes: {
      bookingId: booking._id.toString(),
      eventId: booking.event?._id?.toString() || ''
    }
  });

  await Payment.create({
    booking: booking._id,
    user: user._id,
    event: booking.event._id,
    amount: booking.totalAmount,
    amountInPaise,
    currency,
    razorpayOrderId: order.id,
    status: PAYMENT_RECORD_STATUS.CREATED
  });

  booking.razorpayOrderId = order.id;
  await booking.save();

  return {
    razorpayOrderId: order.id,
    amountInPaise,
    currency,
    keyId: env.razorpayKeyId || 'rzp_test_unconfigured',
    bookingId: booking._id,
    bookingReference: booking.bookingReference
  };
}

export async function verifyAndConfirmPayment(
  { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature },
  user
) {
  const booking = await Booking.findById(bookingId).populate('event');
  if (!booking) {
    throw new ApiError(404, 'Booking not found', ERROR_CODES.NOT_FOUND);
  }
  if (booking.user.toString() !== user._id.toString()) {
    throw new ApiError(403, 'Unauthorized payment verification', ERROR_CODES.FORBIDDEN);
  }

  // Verify HMAC-SHA256 signature strictly on the server
  const expectedSignature = createHmacSignature(
    `${razorpay_order_id}|${razorpay_payment_id}`,
    env.razorpayKeySecret
  );
  if (!timingSafeCompareHex(expectedSignature, razorpay_signature)) {
    throw new ApiError(
      400,
      'Payment signature verification failed',
      ERROR_CODES.PAYMENT_SIGNATURE_INVALID
    );
  }

  // Idempotent handling for duplicate callbacks
  if (
    booking.status === BOOKING_STATUS.CONFIRMED &&
    booking.paymentReference === razorpay_payment_id
  ) {
    const tickets = await Ticket.find({ booking: booking._id }).lean();
    return { booking, tickets, idempotentReplay: true };
  }

  if (booking.status !== BOOKING_STATUS.PENDING_PAYMENT) {
    throw new ApiError(
      409,
      `Booking cannot be confirmed from status ${booking.status}`,
      ERROR_CODES.CONFLICT
    );
  }

  let confirmedBooking;
  let issuedTickets = [];

  await runInTransaction(async (session) => {
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: BOOKING_STATUS.PENDING_PAYMENT
      },
      {
        $set: {
          status: BOOKING_STATUS.CONFIRMED,
          paymentStatus: PAYMENT_STATUS.PAID,
          paymentReference: razorpay_payment_id,
          razorpayOrderId: razorpay_order_id,
          confirmedAt: new Date(),
          expiresAt: null
        }
      },
      { returnDocument: 'after', session }
    ).populate('event');

    if (!updatedBooking) {
      confirmedBooking = await Booking.findById(booking._id).populate('event');
      issuedTickets = await Ticket.find({ booking: booking._id }).lean();
      return;
    }

    confirmedBooking = updatedBooking;

    await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        $set: {
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          status: PAYMENT_RECORD_STATUS.CAPTURED,
          paidAt: new Date()
        }
      },
      session ? { session } : {}
    );

    await Event.findByIdAndUpdate(
      booking.event._id,
      { $inc: { bookingCount: booking.quantity } },
      session ? { session } : {}
    );

    issuedTickets = await issueTicketsForBooking(
      { booking: confirmedBooking, event: booking.event, user },
      session
    );

    await createNotification(
      {
        userId: user._id,
        type: NOTIFICATION_TYPES.BOOKING_CONFIRMED,
        title: 'Payment Verified & Booking Confirmed',
        message: `Your payment for ${booking.event.title} (${booking.bookingReference}) succeeded. Your digital tickets are ready.`,
        link: `/dashboard/bookings/${booking._id}`,
        metadata: { bookingId: booking._id, paymentId: razorpay_payment_id }
      },
      session
    );
  });

  await sendBookingConfirmationEmail(user, confirmedBooking, booking.event);

  return { booking: confirmedBooking, tickets: issuedTickets, idempotentReplay: false };
}

export async function recordPaymentFailure({ bookingId, razorpay_order_id, reason }, user) {
  const booking = await Booking.findById(bookingId).populate('event', 'title');
  if (!booking) {
    throw new ApiError(404, 'Booking not found', ERROR_CODES.NOT_FOUND);
  }
  if (booking.user.toString() !== user._id.toString()) {
    throw new ApiError(403, 'Unauthorized payment update', ERROR_CODES.FORBIDDEN);
  }

  if (booking.status === BOOKING_STATUS.PAYMENT_FAILED) {
    return booking;
  }
  if (booking.status !== BOOKING_STATUS.PENDING_PAYMENT) {
    throw new ApiError(409, 'Booking is not awaiting payment', ERROR_CODES.CONFLICT);
  }

  let failedBooking;

  await runInTransaction(async (session) => {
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
          cancellationReason: reason || 'Payment failed'
        }
      },
      { returnDocument: 'after', session }
    );

    if (!updated) {
      failedBooking = await Booking.findById(booking._id);
      return;
    }

    failedBooking = updated;

    await Event.findByIdAndUpdate(
      booking.event._id,
      { $inc: { availableSeats: booking.quantity } },
      session ? { session } : {}
    );

    if (razorpay_order_id || booking.razorpayOrderId) {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id || booking.razorpayOrderId },
        {
          $set: {
            status: PAYMENT_RECORD_STATUS.FAILED,
            failureReason: reason || 'Payment failed'
          }
        },
        session ? { session } : {}
      );
    }

    await createNotification(
      {
        userId: user._id,
        type: NOTIFICATION_TYPES.PAYMENT_STATUS,
        title: 'Payment Failed',
        message: `Payment for booking ${booking.bookingReference} failed. Reserved seats have been released.`,
        link: `/dashboard/bookings/${booking._id}`,
        metadata: { bookingId: booking._id }
      },
      session
    );
  });

  return failedBooking;
}

export async function handleRazorpayWebhook(rawBody, signatureHeader) {
  if (!env.razorpayWebhookSecret) {
    throw new ApiError(400, 'Webhook secret is not configured', ERROR_CODES.VALIDATION_ERROR);
  }
  const expected = createHmacSignature(rawBody, env.razorpayWebhookSecret);
  if (!timingSafeCompareHex(expected, signatureHeader)) {
    throw new ApiError(400, 'Invalid webhook signature', ERROR_CODES.PAYMENT_SIGNATURE_INVALID);
  }

  const eventPayload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
  const eventType = eventPayload?.event;
  const paymentEntity = eventPayload?.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    return { processed: false };
  }

  const paymentDoc = await Payment.findOne({ razorpayOrderId: paymentEntity.order_id });
  if (!paymentDoc) {
    return { processed: false };
  }

  const user = await User.findById(paymentDoc.user);
  if (!user) return { processed: false };

  if (eventType === 'payment.captured') {
    const booking = await Booking.findById(paymentDoc.booking).populate('event');
    if (booking && booking.status === BOOKING_STATUS.PENDING_PAYMENT) {
      const signature = createHmacSignature(
        `${paymentEntity.order_id}|${paymentEntity.id}`,
        env.razorpayKeySecret
      );
      await verifyAndConfirmPayment(
        {
          bookingId: booking._id.toString(),
          razorpay_order_id: paymentEntity.order_id,
          razorpay_payment_id: paymentEntity.id,
          razorpay_signature: signature
        },
        user
      );
    }
    return { processed: true, eventType };
  }

  if (eventType === 'payment.failed') {
    const booking = await Booking.findById(paymentDoc.booking);
    if (booking && booking.status === BOOKING_STATUS.PENDING_PAYMENT) {
      await recordPaymentFailure(
        {
          bookingId: booking._id.toString(),
          razorpay_order_id: paymentEntity.order_id,
          reason: paymentEntity.error_description || 'Gateway payment failed'
        },
        user
      );
    }
    return { processed: true, eventType };
  }

  return { processed: false, eventType };
}

export async function getMyPayments(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });
  const [payments, total] = await Promise.all([
    Payment.find({ user: userId })
      .populate('event', 'title eventCode startDate')
      .populate('booking', 'bookingReference quantity status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments({ user: userId })
  ]);
  return { payments, meta: buildPaginationMeta({ page, limit, total }) };
}

export async function processRefund(refundId, adminUser, { status, razorpayRefundId, reason }) {
  const refund = await Refund.findById(refundId);
  if (!refund) {
    throw new ApiError(404, 'Refund record not found', ERROR_CODES.NOT_FOUND);
  }
  if (refund.status === REFUND_STATUS.PROCESSED) {
    throw new ApiError(409, 'Refund has already been processed', ERROR_CODES.CONFLICT);
  }

  let updatedBooking;

  await runInTransaction(async (session) => {
    refund.status = status;
    refund.processedBy = adminUser._id;
    refund.processedAt = new Date();
    if (razorpayRefundId) refund.razorpayRefundId = razorpayRefundId;
    if (reason) refund.reason = reason;
    await refund.save(session ? { session } : {});

    if (status === REFUND_STATUS.PROCESSED) {
      updatedBooking = await Booking.findByIdAndUpdate(
        refund.booking,
        {
          $set: {
            status: BOOKING_STATUS.REFUNDED,
            paymentStatus: PAYMENT_STATUS.REFUNDED
          }
        },
        { returnDocument: 'after', session }
      );

      if (refund.payment) {
        await Payment.findByIdAndUpdate(
          refund.payment,
          { $set: { status: PAYMENT_RECORD_STATUS.REFUNDED } },
          session ? { session } : {}
        );
      }

      await createNotification(
        {
          userId: refund.user,
          type: NOTIFICATION_TYPES.PAYMENT_STATUS,
          title: 'Refund Processed',
          message: `Your refund of ${refund.currency} ${refund.amount} has been processed.`,
          link: `/dashboard/bookings/${refund.booking}`,
          metadata: { refundId: refund._id, bookingId: refund.booking }
        },
        session
      );
    } else {
      updatedBooking = await Booking.findById(refund.booking);
    }

    await AuditLog.create(
      [
        {
          actor: adminUser._id,
          action: 'PROCESS_REFUND',
          targetType: 'Refund',
          targetId: refund._id.toString(),
          details: { status, amount: refund.amount, bookingId: refund.booking.toString() }
        }
      ],
      session ? { session } : {}
    );
  });

  return { refund, booking: updatedBooking };
}
