import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getMyOrders,
  getOrderById,
} from '../controllers/orderController.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(verifyToken);

router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelMyOrder);

export default router;
