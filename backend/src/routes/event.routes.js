import { Router } from 'express';
import * as eventController from '../controllers/event.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { uploadSingleBanner } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../constants/roles.js';
import {
  addSeatsSchema,
  createEventSchema,
  updateEventSchema
} from '../validators/event.validator.js';

const router = Router();

// IMPORTANT: Static routes MUST be registered before dynamic /:id routes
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

export default router;
