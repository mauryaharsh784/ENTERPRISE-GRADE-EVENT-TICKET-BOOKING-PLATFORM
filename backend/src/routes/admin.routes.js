import { Router } from 'express';
import { z } from 'zod';
import * as adminController from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ORGANIZER_APPLICATION_STATUS, ROLES, USER_STATUS } from '../constants/roles.js';
import { EVENT_STATUS } from '../constants/statuses.js';
import { processRefundSchema } from '../validators/payment.validator.js';

const updateUserStatusSchema = z.object({
  status: z.enum(Object.values(USER_STATUS))
});

const reviewOrgAppSchema = z.object({
  status: z.enum([ORGANIZER_APPLICATION_STATUS.APPROVED, ORGANIZER_APPLICATION_STATUS.REJECTED]),
  rejectionReason: z.string().trim().max(500).optional()
});

const updateEventFlagsSchema = z.object({
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  status: z.enum(Object.values(EVENT_STATUS)).optional()
});

const broadcastSchema = z.object({
  title: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(1000),
  targetRole: z.enum(Object.values(ROLES)).optional()
});

const updateSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(80).optional(),
  supportEmail: z.string().trim().email().optional(),
  bookingReservationMinutes: z.coerce.number().int().min(5).max(60).optional(),
  platformFeePercent: z.coerce.number().min(0).max(30).optional(),
  allowOrganizerApplications: z.boolean().optional(),
  featuredBannerTitle: z.string().trim().max(160).optional(),
  featuredBannerSubtitle: z.string().trim().max(300).optional(),
  maintenanceMode: z.boolean().optional()
});

const router = Router();
router.use(authenticate, requireRoles(ROLES.ADMIN));

router.get('/overview', adminController.getOverview);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', validate(updateUserStatusSchema), adminController.updateUserStatus);
router.get('/organizer-applications', adminController.listOrganizerApplications);
router.patch(
  '/organizer-applications/:id',
  validate(reviewOrgAppSchema),
  adminController.reviewOrganizerApplication
);
router.get('/events', adminController.listAllEvents);
router.patch('/events/:id/flags', validate(updateEventFlagsSchema), adminController.updateEventFlags);
router.get('/bookings', adminController.listAllBookings);
router.get('/payments', adminController.listAllPayments);
router.get('/refunds', adminController.listAllRefunds);
router.patch(
  '/refunds/:id/process',
  validate(processRefundSchema),
  adminController.handleProcessRefund
);
router.post(
  '/notifications/broadcast',
  validate(broadcastSchema),
  adminController.broadcastNotification
);
router.get('/reports', adminController.getReports);
router.get('/settings', adminController.getSettings);
router.put('/settings', validate(updateSettingsSchema), adminController.updateSettings);
router.get('/audit-logs', adminController.listAuditLogs);

export default router;
