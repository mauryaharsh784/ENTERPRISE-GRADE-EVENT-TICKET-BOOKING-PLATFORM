import * as adminService from '../services/admin.service.js';
import { processRefund } from '../services/payment.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminOverview();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Admin overview fetched successfully',
    data
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await adminService.listUsers(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Users fetched successfully',
    data: users,
    meta
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(
    req.params.id,
    req.body.status,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'User status updated',
    data: user
  });
});

export const listOrganizerApplications = asyncHandler(async (req, res) => {
  const apps = await adminService.listOrganizerApplications(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer applications fetched successfully',
    data: apps
  });
});

export const reviewOrganizerApplication = asyncHandler(async (req, res) => {
  const updated = await adminService.reviewOrganizerApplication(
    req.params.id,
    req.body,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer application reviewed',
    data: updated
  });
});

export const listAllEvents = asyncHandler(async (req, res) => {
  const { events, meta } = await adminService.listAllEvents(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All events fetched successfully',
    data: events,
    meta
  });
});

export const updateEventFlags = asyncHandler(async (req, res) => {
  const event = await adminService.updateEventFlags(req.params.id, req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event flags updated',
    data: event
  });
});

export const listAllBookings = asyncHandler(async (req, res) => {
  const { bookings, meta } = await adminService.listAllBookings(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All bookings fetched successfully',
    data: bookings,
    meta
  });
});

export const listAllPayments = asyncHandler(async (req, res) => {
  const { payments, meta } = await adminService.listAllPayments(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All payments fetched successfully',
    data: payments,
    meta
  });
});

export const listAllRefunds = asyncHandler(async (req, res) => {
  const refunds = await adminService.listAllRefunds(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Refunds fetched successfully',
    data: refunds
  });
});

export const handleProcessRefund = asyncHandler(async (req, res) => {
  const result = await processRefund(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Refund processed successfully',
    data: result
  });
});

export const broadcastNotification = asyncHandler(async (req, res) => {
  const result = await adminService.broadcastNotification(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Notification broadcast sent',
    data: result
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const result = await adminService.getAdminReports({ format: req.query.format });
  if (req.query.format === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="eventify-platform-report.csv"');
    return res.status(200).send(result);
  }
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Platform report fetched successfully',
    data: result
  });
});

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await adminService.getPlatformSettings();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Platform settings fetched',
    data: settings
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.updatePlatformSettings(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Platform settings updated',
    data: settings
  });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { logs, meta } = await adminService.listAuditLogs(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Audit logs fetched successfully',
    data: logs,
    meta
  });
});
