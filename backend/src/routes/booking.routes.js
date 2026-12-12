import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { cancelBookingSchema } from '../validators/booking.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', bookingController.getMyBookings);
router.get('/:id', bookingController.getBookingById);
router.post('/:id/cancel', validate(cancelBookingSchema), bookingController.cancelBooking);

export default router;
