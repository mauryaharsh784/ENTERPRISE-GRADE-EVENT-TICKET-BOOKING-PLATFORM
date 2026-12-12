import * as bookingService from '../services/booking.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createBooking = asyncHandler(async (req, res) => {
  const { booking, idempotentReplay } = await bookingService.createBooking({
    eventId: req.params.id,
    user: req.user,
    quantity: req.body.quantity,
    couponCode: req.body.couponCode,
    idempotencyKey: req.body.idempotencyKey
  });

  return sendSuccess(res, {
    statusCode: idempotentReplay ? 200 : 201,
    message: idempotentReplay
      ? 'Booking retrieved (idempotent replay)'
      : 'Booking created successfully',
    data: booking
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { bookings, meta } = await bookingService.getMyBookings(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Bookings fetched successfully',
    data: bookings,
    meta
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const details = await bookingService.getBookingById(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Booking details fetched successfully',
    data: details
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(
    req.params.id,
    req.user,
    req.body?.reason
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Booking cancelled successfully',
    data: booking
  });
});
