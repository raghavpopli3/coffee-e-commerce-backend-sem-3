import { Router } from 'express';
import {
  getAdminOrders,
  getAdminProducts,
  getAnalytics,
  updateOrderStatus,
} from '../controllers/adminController.js';
import { isAdmin, verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(verifyToken, isAdmin);

router.get('/analytics', getAnalytics);
router.get('/products', getAdminProducts);
router.get('/orders', getAdminOrders);
router.put('/orders/:id/status', updateOrderStatus);

export default router;
