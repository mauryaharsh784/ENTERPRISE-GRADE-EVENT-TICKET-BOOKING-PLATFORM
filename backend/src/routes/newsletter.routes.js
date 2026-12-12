import { Router } from 'express';
import { z } from 'zod';
import { subscribeNewsletter } from '../controllers/newsletter.controller.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const subscribeSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase()
});

const router = Router();
router.post('/subscribe', authRateLimiter, validate(subscribeSchema), subscribeNewsletter);

export default router;
