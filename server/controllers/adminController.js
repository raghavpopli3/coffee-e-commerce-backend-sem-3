import { Category } from '../models/Category.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { roundMoney } from '../utils/pricing.js';

const LOW_STOCK_THRESHOLD = 8;

export const getAnalytics = asyncHandler(async (_req, res) => {
  const [
    revenueResult,
    totalOrders,
    totalCustomers,
    totalProducts,
    totalCategories,
    lowStockProducts,
    outOfStockCount,
    recentOrders,
    statusBreakdown,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'Paid', orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Category.countDocuments(),
    Product.find({ stock: { $lte: LOW_STOCK_THRESHOLD } })
      .populate('categoryId', 'name slug')
      .sort({ stock: 1 })
      .limit(10)
      .lean(),
    Product.countDocuments({ stock: 0 }),
    Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
  ]);

  const totalRevenue = roundMoney(revenueResult[0]?.total || 0);
  const ordersByStatus = Object.fromEntries(
    statusBreakdown.map((entry) => [entry._id, entry.count])
  );

  res.status(200).json({
    success: true,
    analytics: {
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      totalCategories,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      lowStockProducts,
      recentOrders,
      ordersByStatus,
    },
  });
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const { search = '', category = 'all', status = 'all', page = '1', limit = '20' } = req.query;
  const filter = {};

  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { origin: regex }, { slug: regex }];
  }
  if (category && category !== 'all') {
    filter.categoryId = category;
  }
  if (status && status !== 'all') {
    filter.status = status;
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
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

export const getAdminOrders = asyncHandler(async (req, res) => {
  const { status = 'all', search = '', page = '1', limit = '20' } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  }
  if (search && String(search).trim()) {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ orderNumber: regex }, { 'addressSnapshot.fullName': regex }];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, note } = req.body;
  const allowed = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  if (!allowed.includes(orderStatus)) {
    throw new AppError(`Invalid order status. Allowed: ${allowed.join(', ')}`, 400);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const previousStatus = order.orderStatus;
  if (previousStatus === orderStatus) {
    const populated = await Order.findById(order._id).populate('userId', 'name email').lean();
    return res.status(200).json({
      success: true,
      message: 'Order status unchanged.',
      order: populated,
    });
  }

  order.orderStatus = orderStatus;
  order.statusHistory.push({
    status: orderStatus,
    note: String(note || `Order marked as ${orderStatus} by Admin.`).trim(),
    timestamp: new Date(),
  });
  await order.save();

  // Restore inventory if cancelled from an active state
  if (orderStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
    await Promise.all(
      order.itemsSnapshot.map((item) =>
        Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } })
      )
    );
  }

  const populated = await Order.findById(order._id).populate('userId', 'name email').lean();
  res.status(200).json({
    success: true,
    message: `Order ${order.orderNumber} updated to ${orderStatus}.`,
    order: populated,
  });
});
