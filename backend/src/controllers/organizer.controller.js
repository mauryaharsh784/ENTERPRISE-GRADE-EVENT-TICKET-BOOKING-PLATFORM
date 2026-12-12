import * as organizerService from '../services/organizer.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await organizerService.getOrganizerOverview(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer overview fetched successfully',
    data
  });
});

export const getMyEvents = asyncHandler(async (req, res) => {
  const { events, meta } = await organizerService.getOrganizerEvents(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer events fetched successfully',
    data: events,
    meta
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { bookings, meta } = await organizerService.getOrganizerBookings(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer event bookings fetched successfully',
    data: bookings,
    meta
  });
});

export const getEventAttendees = asyncHandler(async (req, res) => {
  const attendees = await organizerService.getEventAttendees(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendees fetched successfully',
    data: attendees
  });
});

export const exportEventAttendees = asyncHandler(async (req, res) => {
  const csv = await organizerService.exportEventAttendeesCsv(req.params.id, req.user);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="attendees-${req.params.id}.csv"`);
  return res.status(200).send(csv);
});

export const getRevenueReport = asyncHandler(async (req, res) => {
  const report = await organizerService.getOrganizerRevenueReport(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Revenue report fetched successfully',
    data: report
  });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await organizerService.createOrganizerCoupon(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Promo code created successfully',
    data: coupon
  });
});

export const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await organizerService.listOrganizerCoupons(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Promo codes fetched successfully',
    data: coupons
  });
});
