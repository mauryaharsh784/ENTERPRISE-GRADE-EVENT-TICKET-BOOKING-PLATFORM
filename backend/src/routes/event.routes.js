import { Router } from 'express';
import { z } from 'zod';
import * as eventController from '../controllers/event.controller.js';
import * as bookingController from '../controllers/booking.controller.js';
import * as reviewController from '../controllers/review.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { uploadSingleBanner } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../constants/roles.js';
import { createBookingSchema } from '../validators/booking.validator.js';
import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema
} from '../validators/event.validator.js';

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(5).max(1000)
});

const router = Router();

// IMPORTANT: Static routes MUST be registered before dynamic /:id routes
router.get('/stats', eventController.getPublicStats);
router.get('/search', eventController.searchEvents);
router.get('/featured', eventController.getFeaturedEvents);
router.get('/trending', eventController.getTrendingEvents);
router.get('/', eventController.getEvents);

router.get('/:id/similar', eventController.getSimilarEvents);
router.get('/:id', eventController.getEventById);

router.post(
  '/',
  authenticate,
  requireRoles(ROLES.ORGANIZER, ROLES.ADMIN),
  uploadSingleBanner,
  validate(createEventSchema),
  eventController.createEvent
);

router.put(
  '/:id',
  authenticate,
  requireRoles(ROLES.ORGANIZER, ROLES.ADMIN),
  uploadSingleBanner,
  validate(updateEventSchema),
  eventController.updateEvent
);

router.delete(
  '/:id',
  authenticate,
  requireRoles(ROLES.ORGANIZER, ROLES.ADMIN),
  eventController.deleteEvent
);

router.post(
  '/:id/add-seats',
  authenticate,
  requireRoles(ROLES.ORGANIZER, ROLES.ADMIN),
  validate(addSeatsSchema),
  eventController.addSeats
);

router.post(
  '/:id/book',
  authenticate,
  validate(createBookingSchema),
  bookingController.createBooking
);

router.get('/:id/reviews', reviewController.getEventReviews);
router.post('/:id/reviews', authenticate, validate(reviewSchema), reviewController.submitEventReview);
router.post('/:id/waitlist', authenticate, reviewController.joinWaitlist);

export default router;
