import { Router } from 'express';
import {
  getWishlist,
  removeFromWishlist,
  toggleWishlist,
} from '../controllers/wishlistController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(verifyToken);

router.get('/', getWishlist);
router.post('/toggle', toggleWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
