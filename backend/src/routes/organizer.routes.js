import { Router } from 'express';
import { z } from 'zod';
import * as organizerController from '../controllers/organizer.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../constants/roles.js';

const createCouponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  description: z.string().trim().max(200).optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().min(1),
  maxDiscountAmount: z.coerce.number().min(0).optional().nullable(),
  minOrderAmount: z.coerce.number().min(0).optional(),
  usageLimit: z.coerce.number().int().min(1).optional().nullable(),
  validUntil: z.coerce.date(),
  event: z.string().regex(/^[0-9a-fA-F]{24}$/).optional().nullable()
});

const router = Router();
router.use(authenticate, requireRoles(ROLES.ORGANIZER, ROLES.ADMIN));

router.get('/overview', organizerController.getOverview);
router.get('/events', organizerController.getMyEvents);
router.get('/bookings', organizerController.getMyBookings);
router.get('/events/:id/attendees', organizerController.getEventAttendees);
router.get('/events/:id/attendees/export', organizerController.exportEventAttendees);
router.get('/reports/revenue', organizerController.getRevenueReport);
router.get('/coupons', organizerController.listCoupons);
router.post('/coupons', validate(createCouponSchema), organizerController.createCoupon);

export default router;
