import { Product } from '../models/Product.js';
import { Wishlist } from '../models/Wishlist.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function getPopulatedWishlist(userId) {
  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'productIds',
    match: { status: 'active' },
    populate: { path: 'categoryId', select: 'name slug' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, productIds: [] });
    return [];
  }

  return (wishlist.productIds || []).filter(Boolean);
}

export const getWishlist = asyncHandler(async (req, res) => {
  const items = await getPopulatedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    items,
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) {
    throw new AppError('Product ID is required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product not found.', 404);
  }

  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ userId: req.user._id, productIds: [] });
  }

  const existsIndex = wishlist.productIds.findIndex(
    (id) => id.toString() === product._id.toString()
  );

  let added = false;
  if (existsIndex >= 0) {
    wishlist.productIds.splice(existsIndex, 1);
  } else {
    wishlist.productIds.push(product._id);
    added = true;
  }

  await wishlist.save();
  const items = await getPopulatedWishlist(req.user._id);

  res.status(200).json({
    success: true,
    added,
    message: added
      ? `Saved "${product.name}" to your wishlist.`
      : `Removed "${product.name}" from your wishlist.`,
    items,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { productIds: productId } }
  );

  const items = await getPopulatedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Removed from wishlist.',
    items,
  });
});
