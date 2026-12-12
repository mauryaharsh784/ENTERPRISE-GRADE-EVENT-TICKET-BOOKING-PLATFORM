import { Router } from 'express';
import * as categoryController from '../controllers/category.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRoles } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ROLES } from '../constants/roles.js';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator.js';

const router = Router();

router.get('/', categoryController.getCategories);
router.post(
  '/',
  authenticate,
  requireRoles(ROLES.ADMIN),
  validate(createCategorySchema),
  categoryController.createCategory
);
router.put(
  '/:id',
  authenticate,
  requireRoles(ROLES.ADMIN),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete('/:id', authenticate, requireRoles(ROLES.ADMIN), categoryController.deleteCategory);

export default router;
