import { Router } from 'express';
import * as wishlistController from '../controllers/wishlist.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.post('/:eventId', wishlistController.toggleWishlist);
router.delete('/:eventId', wishlistController.removeFromWishlist);

export default router;
