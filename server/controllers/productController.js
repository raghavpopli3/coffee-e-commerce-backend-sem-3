import mongoose from 'mongoose';
import { Cart } from '../models/Cart.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Wishlist } from '../models/Wishlist.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$productId',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats[0]
    ? Math.round(stats[0].averageRating * 10) / 10
    : 0;
  const reviewCount = stats[0] ? stats[0].reviewCount : 0;

  await Product.findByIdAndUpdate(productId, { averageRating, reviewCount });
  return { averageRating, reviewCount };
}

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    roastLevel = '',
    brewStyle = '',
    minPrice,
    maxPrice,
    inStock,
    sort = 'newest',
    page = '1',
    limit = '9',
    includeDrafts = 'false',
  } = req.query;

  const filter = {};

  if (!(includeDrafts === 'true' && req.user?.role === 'admin')) {
    filter.status = 'active';
  }

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: regex },
      { description: regex },
      { origin: regex },
      { tastingNotes: regex },
    ];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(String(category))) {
      filter.categoryId = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() }).lean();
      if (!catDoc) {
        return res.status(200).json({
          success: true,
          products: [],
          pagination: { total: 0, page: 1, limit: Number(limit) || 9, pages: 0 },
        });
      }
      filter.categoryId = catDoc._id;
    }
  }

  if (roastLevel && roastLevel !== 'all') {
    filter.roastLevel = roastLevel;
  }

  if (brewStyle && brewStyle !== 'all') {
    filter.brewStyle = brewStyle;
  }

  if (minPrice !== undefined && minPrice !== '') {
    filter.price = { ...filter.price, $gte: Number(minPrice) };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    filter.price = { ...filter.price, $lte: Number(maxPrice) };
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  const sortMap = {
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 },
    rating: { averageRating: -1, reviewCount: -1, createdAt: -1 },
    newest: { createdAt: -1 },
  };
  const sortOption = sortMap[String(sort)] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10) || 9));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const param = String(req.params.slug || '').trim();
  const query = mongoose.Types.ObjectId.isValid(param)
    ? { $or: [{ slug: param.toLowerCase() }, { _id: param }] }
    : { slug: param.toLowerCase() };

  const product = await Product.findOne(query)
    .populate('categoryId', 'name slug description')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  if (product.status === 'draft' && req.user?.role !== 'admin') {
    throw new AppError('Product not found.', 404);
  }

  const reviews = await Review.find({ productId: product._id })
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    product,
    reviews,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    slug: rawSlug,
    description,
    origin,
    brewStyle,
    price,
    images,
    categoryId,
    roastLevel,
    tastingNotes,
    variants,
    stock,
    status,
  } = req.body;

  if (!name || !String(name).trim()) {
    throw new AppError('Product name is required.', 400);
  }
  if (!description || !String(description).trim()) {
    throw new AppError('Product description is required.', 400);
  }
  if (price === undefined || Number(price) < 0 || Number.isNaN(Number(price))) {
    throw new AppError('A valid non-negative price is required.', 400);
  }
  if (stock === undefined || Number(stock) < 0 || Number.isNaN(Number(stock))) {
    throw new AppError('A valid non-negative stock quantity is required.', 400);
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const baseSlug = slugify(rawSlug || name);
  if (!baseSlug) {
    throw new AppError('Unable to derive a valid slug from product name.', 400);
  }
  let slug = baseSlug;
  const existing = await Product.findOne({ slug });
  if (existing) {
    slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  const normalizedNotes = Array.isArray(tastingNotes)
    ? tastingNotes.map((n) => String(n).trim()).filter(Boolean)
    : String(tastingNotes || '')
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);

  const normalizedImages =
    Array.isArray(images) && images.length > 0
      ? images.map((img) => String(img).trim()).filter(Boolean)
      : ['/images/products/espresso-blend.jpg'];

  const normalizedVariants = {
    grindTypes:
      Array.isArray(variants?.grindTypes) && variants.grindTypes.length > 0
        ? variants.grindTypes.map((g) => String(g).trim()).filter(Boolean)
        : ['Whole Bean', 'Pour-Over', 'Espresso', 'French Press'],
    bagSizes:
      Array.isArray(variants?.bagSizes) && variants.bagSizes.length > 0
        ? variants.bagSizes.map((b) => String(b).trim()).filter(Boolean)
        : ['250g', '500g', '1kg'],
  };

  const product = await Product.create({
    name: String(name).trim(),
    slug,
    description: String(description).trim(),
    origin: String(origin || 'Small-Lot Roastery Selection').trim(),
    brewStyle: String(brewStyle || '').trim(),
    price: Number(price),
    images: normalizedImages,
    categoryId: category._id,
    roastLevel: roastLevel || 'Medium',
    tastingNotes: normalizedNotes,
    variants: normalizedVariants,
    stock: Math.floor(Number(stock)),
    status: status === 'draft' ? 'draft' : 'active',
  });

  const populated = await Product.findById(product._id).populate('categoryId', 'name slug').lean();

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const {
    name,
    slug: rawSlug,
    description,
    origin,
    brewStyle,
    price,
    images,
    categoryId,
    roastLevel,
    tastingNotes,
    variants,
    stock,
    status,
  } = req.body;

  if (name !== undefined) {
    if (!String(name).trim()) throw new AppError('Product name cannot be empty.', 400);
    product.name = String(name).trim();
  }
  if (rawSlug !== undefined) {
    const nextSlug = slugify(rawSlug);
    if (!nextSlug) throw new AppError('Slug cannot be empty.', 400);
    product.slug = nextSlug;
  }
  if (description !== undefined) {
    if (!String(description).trim()) throw new AppError('Description cannot be empty.', 400);
    product.description = String(description).trim();
  }
  if (origin !== undefined) product.origin = String(origin).trim();
  if (brewStyle !== undefined) product.brewStyle = String(brewStyle).trim();
  if (price !== undefined) {
    if (Number(price) < 0 || Number.isNaN(Number(price))) {
      throw new AppError('Price must be a non-negative number.', 400);
    }
    product.price = Number(price);
  }
  if (stock !== undefined) {
    if (Number(stock) < 0 || Number.isNaN(Number(stock))) {
      throw new AppError('Stock must be a non-negative number.', 400);
    }
    product.stock = Math.floor(Number(stock));
  }
  if (categoryId !== undefined) {
    const cat = await Category.findById(categoryId);
    if (!cat) throw new AppError('Selected category does not exist.', 400);
    product.categoryId = cat._id;
  }
  if (roastLevel !== undefined) product.roastLevel = roastLevel;
  if (status !== undefined) product.status = status === 'draft' ? 'draft' : 'active';
  if (Array.isArray(images) && images.length > 0) {
    product.images = images.map((img) => String(img).trim()).filter(Boolean);
  }
  if (tastingNotes !== undefined) {
    product.tastingNotes = Array.isArray(tastingNotes)
      ? tastingNotes.map((n) => String(n).trim()).filter(Boolean)
      : String(tastingNotes)
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean);
  }
  if (variants !== undefined) {
    product.variants = {
      grindTypes:
        Array.isArray(variants.grindTypes) && variants.grindTypes.length > 0
          ? variants.grindTypes.map((g) => String(g).trim()).filter(Boolean)
          : product.variants.grindTypes,
      bagSizes:
        Array.isArray(variants.bagSizes) && variants.bagSizes.length > 0
          ? variants.bagSizes.map((b) => String(b).trim()).filter(Boolean)
          : product.variants.bagSizes,
    };
  }

  await product.save();
  const populated = await Product.findById(product._id).populate('categoryId', 'name slug').lean();

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    product: populated,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await Promise.all([
    product.deleteOne(),
    Review.deleteMany({ productId: product._id }),
    Wishlist.updateMany({}, { $pull: { productIds: product._id } }),
    Cart.updateMany({}, { $pull: { items: { productId: product._id } } }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

export const getProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ productId: req.params.id })
    .populate('userId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    reviews,
  });
});

export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new AppError('Rating must be a number between 1 and 5.', 400);
  }
  if (comment.length < 3) {
    throw new AppError('Review comment must be at least 3 characters.', 400);
  }

  const review = await Review.findOneAndUpdate(
    { userId: req.user._id, productId: product._id },
    { rating: Math.round(rating), comment },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('userId', 'name');

  const stats = await recalculateProductRating(product._id);

  res.status(201).json({
    success: true,
    message: 'Review saved.',
    review,
    ...stats,
  });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({
    _id: req.params.reviewId,
    productId: req.params.id,
  });
  if (!review) {
    throw new AppError('Review not found.', 404);
  }

  if (
    review.userId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new AppError('You are not authorized to delete this review.', 403);
  }

  await review.deleteOne();
  const stats = await recalculateProductRating(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Review deleted.',
    ...stats,
  });
});
