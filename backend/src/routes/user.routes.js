import { Router } from 'express';
import { z } from 'zod';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  bio: z.string().trim().max(500).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  organizationName: z.string().trim().max(120).optional(),
  notificationPreferences: z
    .object({
      email: z.boolean().optional(),
      inApp: z.boolean().optional()
    })
    .optional()
});

const organizerApplicationSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  businessEmail: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(6).max(20),
  website: z.string().trim().max(200).optional(),
  description: z.string().trim().min(10).max(1000)
});

const router = Router();
router.use(authenticate);

router.get('/profile', userController.getProfile);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.get('/recently-viewed', userController.getRecentlyViewed);
router.post('/recently-viewed/:eventId', userController.recordRecentlyViewed);
router.post(
  '/organizer-application',
  validate(organizerApplicationSchema),
  userController.submitOrganizerApplication
);
router.get('/organizer-application/me', userController.getMyOrganizerApplications);

export default router;
