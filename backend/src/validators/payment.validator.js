import { z } from 'zod';
import { REFUND_STATUS } from '../constants/statuses.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createOrderSchema = z.object({
  bookingId: z.string().regex(objectIdRegex, 'Valid booking ID is required')
});

export const verifyPaymentSchema = z.object({
  bookingId: z.string().regex(objectIdRegex, 'Valid booking ID is required'),
  razorpay_order_id: z.string().min(3, 'Razorpay order ID is required'),
  razorpay_payment_id: z.string().min(3, 'Razorpay payment ID is required'),
  razorpay_signature: z.string().min(10, 'Razorpay signature is required')
});

export const paymentFailureSchema = z.object({
  bookingId: z.string().regex(objectIdRegex, 'Valid booking ID is required'),
  razorpay_order_id: z.string().optional(),
  reason: z.string().trim().max(300).optional()
});

export const processRefundSchema = z.object({
  status: z.enum([REFUND_STATUS.PROCESSED, REFUND_STATUS.FAILED]),
  razorpayRefundId: z.string().trim().optional(),
  reason: z.string().trim().max(300).optional()
});
