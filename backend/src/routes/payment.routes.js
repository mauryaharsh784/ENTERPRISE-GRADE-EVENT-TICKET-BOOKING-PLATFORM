import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createOrderSchema,
  paymentFailureSchema,
  verifyPaymentSchema
} from '../validators/payment.validator.js';

const router = Router();

router.post('/webhook', paymentController.handleWebhook);

router.use(authenticate);
router.get('/me', paymentController.getMyPayments);
router.post('/create-order', validate(createOrderSchema), paymentController.createOrder);
router.post('/verify', validate(verifyPaymentSchema), paymentController.verifyPayment);
router.post('/failure', validate(paymentFailureSchema), paymentController.handleFailure);

export default router;
