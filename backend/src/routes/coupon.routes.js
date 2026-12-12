import { Router } from 'express';
import { z } from 'zod';
import Event from '../models/Event.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { validateAndCalculateCoupon } from '../services/coupon.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const validateCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  eventId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  quantity: z.number().int().min(1).max(20)
});

const router = Router();

router.post(
  '/validate',
  authenticate,
  validate(validateCouponSchema),
  asyncHandler(async (req, res) => {
    const event = await Event.findById(req.body.eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
    }
    const subtotalAmount = event.ticketPrice * req.body.quantity;
    const { coupon, discountAmount } = await validateAndCalculateCoupon({
      code: req.body.code,
      eventId: event._id,
      subtotalAmount
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Promo code applied',
      data: {
        code: coupon.code,
        discountAmount,
        subtotalAmount,
        totalAmount: Math.max(0, subtotalAmount - discountAmount)
      }
    });
  })
);

export default router;
