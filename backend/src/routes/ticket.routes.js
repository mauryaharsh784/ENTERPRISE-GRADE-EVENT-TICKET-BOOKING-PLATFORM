import { Router } from 'express';
import { z } from 'zod';
import * as ticketController from '../controllers/ticket.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../constants/roles.js';

const verifyTicketSchema = z.object({
  ticketCode: z.string().trim().min(3),
  qrSignature: z.string().trim().min(10),
  redeem: z.boolean().optional().default(false)
});

const router = Router();

router.use(authenticate);

router.get('/me', ticketController.getMyTickets);
router.post(
  '/verify',
  requireRoles(ROLES.ORGANIZER, ROLES.ADMIN),
  validate(verifyTicketSchema),
  ticketController.verifyTicket
);
router.get('/:id/pdf', ticketController.downloadTicketPdf);
router.get('/:id', ticketController.getTicketById);

export default router;
