import * as paymentService from '../services/payment.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req, res) => {
  const order = await paymentService.createPaymentOrder(req.body.bookingId, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Razorpay order created',
    data: order
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyAndConfirmPayment(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.idempotentReplay
      ? 'Payment already verified'
      : 'Payment verified and booking confirmed',
    data: result
  });
});

export const handleFailure = asyncHandler(async (req, res) => {
  const booking = await paymentService.recordPaymentFailure(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payment failure recorded and seats released',
    data: booking
  });
});

export const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await paymentService.handleRazorpayWebhook(req.rawBody || '', signature);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Webhook processed',
    data: result
  });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const { payments, meta } = await paymentService.getMyPayments(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Payments fetched successfully',
    data: payments,
    meta
  });
});
