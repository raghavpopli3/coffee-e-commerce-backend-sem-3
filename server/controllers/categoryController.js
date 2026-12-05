import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { slugify } from '../utils/slugify.js';

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const counts = await Product.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const totalCounts = await Product.aggregate([
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const totalCountMap = new Map(totalCounts.map((c) => [String(c._id), c.count]));

  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
    totalProductCount: totalCountMap.get(String(cat._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    categories: enriched,
  });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  res.status(200).json({
    success: true,
    category,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const slug = slugify(req.body.slug || name);

  if (!name) {
    throw new AppError('Category name is required.', 400);
  }
  if (!slug) {
    throw new AppError('A valid category slug is required.', 400);
  }

  const category = await Category.create({ name, slug, description });
  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw new AppError('Category name cannot be empty.', 400);
    category.name = name;
  }
  if (req.body.slug !== undefined) {
    const slug = slugify(req.body.slug);
    if (!slug) throw new AppError('Category slug cannot be empty.', 400);
    category.slug = slug;
  }
  if (req.body.description !== undefined) {
    category.description = String(req.body.description).trim();
  }

  await category.save();
  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const productCount = await Product.countDocuments({ categoryId: category._id });
  if (productCount > 0) {
    throw new AppError(
      `Cannot delete "${category.name}" while ${productCount} product(s) belong to it. Reassign or delete those products first.`,
      400
    );
  }

  await category.deleteOne();
  res.status(200).json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
