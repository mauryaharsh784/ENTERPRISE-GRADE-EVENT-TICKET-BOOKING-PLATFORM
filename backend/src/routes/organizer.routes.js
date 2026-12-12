import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { ROLES } from '../constants/roles.js';
import { sendSuccess } from '../utils/ApiResponse.js';

const router = Router();

router.use(authenticate, requireRoles(ROLES.ORGANIZER, ROLES.ADMIN));

router.get('/overview', (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer overview ready',
    data: { totalEvents: 0 }
  });
});

export default router;
