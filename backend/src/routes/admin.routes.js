import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { ROLES } from '../constants/roles.js';
import User from '../models/User.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

const router = Router();

router.use(authenticate, requireRoles(ROLES.ADMIN));

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const [users, total] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments({})
    ]);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Users fetched successfully',
      data: users,
      meta: buildPaginationMeta({ page, limit, total })
    });
  })
);

export default router;
