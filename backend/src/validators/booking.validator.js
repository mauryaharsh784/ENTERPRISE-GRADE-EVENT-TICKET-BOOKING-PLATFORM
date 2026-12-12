import { z } from 'zod';

export const createBookingSchema = z.object({
  quantity: z
    .number({ invalid_type_error: 'Ticket quantity must be an integer' })
    .int('Ticket quantity must be an integer')
    .min(1, 'Minimum ticket quantity is 1')
    .max(20, 'Maximum 20 tickets per booking'),
  couponCode: z.string().trim().max(40).optional(),
  idempotencyKey: z.string().trim().min(4).max(120).optional()
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional()
});
