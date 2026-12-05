import { Router } from 'express';
import {
  createOrUpdateReview,
  createProduct,
  deleteProduct,
  deleteReview,
  getProductBySlug,
  getProductReviews,
  getProducts,
  updateProduct,
} from '../controllers/productController.js';
import { isAdmin, optionalAuth, verifyToken } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, getProducts);
router.get('/:slug', optionalAuth, getProductBySlug);
router.post('/', verifyToken, isAdmin, createProduct);
router.put('/:id', verifyToken, isAdmin, updateProduct);
router.delete('/:id', verifyToken, isAdmin, deleteProduct);

router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', verifyToken, createOrUpdateReview);
router.delete('/:id/reviews/:reviewId', verifyToken, deleteReview);

export default router;
