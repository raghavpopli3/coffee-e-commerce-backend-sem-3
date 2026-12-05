import crypto from 'crypto';
import { Address } from '../models/Address.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderTotals, getVariantPrice, roundMoney } from '../utils/pricing.js';

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const token = crypto.randomInt(100000, 999999);
  return `TB-${year}-${token}`;
}

export const createOrder = asyncHandler(async (req, res) => {
  const {
    addressId,
    newAddress,
    saveNewAddress = false,
    paymentMethod = 'Simulated Card',
    paymentSimulation = 'success',
  } = req.body;

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new AppError('Your shopping bag is empty.', 400);
  }

  let addressSnapshot;
  if (addressId) {
    const saved = await Address.findById(addressId);
    if (!saved) {
      throw new AppError('Selected shipping address was not found.', 404);
    }
    if (saved.userId.toString() !== req.user._id.toString()) {
      throw new AppError('You are not authorized to use this address.', 403);
    }
    addressSnapshot = {
      fullName: saved.fullName,
      phone: saved.phone,
      street: saved.street,
      city: saved.city,
      state: saved.state,
      postalCode: saved.postalCode,
      country: saved.country,
    };
  } else if (newAddress) {
    const { fullName, phone, street, city, state, postalCode, country = 'India' } = newAddress;
    if (!fullName || !phone || !street || !city || !state || !postalCode || !country) {
      throw new AppError('Please complete all required shipping address fields.', 400);
    }
    addressSnapshot = {
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      street: String(street).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      postalCode: String(postalCode).trim(),
      country: String(country).trim(),
    };

    if (saveNewAddress) {
      const existingCount = await Address.countDocuments({ userId: req.user._id });
      await Address.create({
        userId: req.user._id,
        ...addressSnapshot,
        isDefault: existingCount === 0,
      });
    }
  } else {
    throw new AppError('Please select or enter a shipping address.', 400);
  }

  // Validate products and stock before mock payment
  const preparedItems = [];
  for (const item of cart.items) {
    const product = await Product.findById(item.productId);
    if (!product || product.status !== 'active') {
      throw new AppError('One of the items in your bag is no longer available.', 400);
    }
    if (product.stock < item.quantity) {
      throw new AppError(
        `Insufficient stock for "${product.name}". Only ${product.stock} remaining.`,
        400
      );
    }
    const unitPrice = getVariantPrice(product.price, item.variant.bagSize);
    preparedItems.push({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || '/images/products/espresso-blend.jpg',
      variant: {
        grindType: item.variant.grindType,
        bagSize: item.variant.bagSize,
      },
      quantity: item.quantity,
      unitPrice,
      lineTotal: roundMoney(unitPrice * item.quantity),
    });
  }

  if (paymentSimulation === 'failure') {
    return res.status(402).json({
      success: false,
      paymentStatus: 'Failed',
      message:
        'Mock payment declined (simulated failure). Your bag items are untouched — try Simulate Success to complete checkout.',
    });
  }

  // Atomically decrement stock with compensating rollback on contention
  const deducted = [];
  try {
    for (const item of preparedItems) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId,
          status: 'active',
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(
          `Insufficient stock for "${item.name}" during checkout. Please adjust quantity.`,
          400
        );
      }
      deducted.push({ productId: item.productId, quantity: item.quantity });
    }
  } catch (err) {
    await Promise.all(
      deducted.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } })
      )
    );
    throw err;
  }

  const totals = calculateOrderTotals(preparedItems);
  const validMethod =
    paymentMethod === 'Simulated UPI' ? 'Simulated UPI' : 'Simulated Card';

  let order;
  try {
    order = await Order.create({
      userId: req.user._id,
      orderNumber: generateOrderNumber(),
      addressSnapshot,
      itemsSnapshot: preparedItems,
      ...totals,
      paymentMethod: validMethod,
      paymentStatus: 'Paid',
      orderStatus: 'Placed',
      statusHistory: [
        {
          status: 'Placed',
          note: `Order placed via ${validMethod} (Mock Payment Confirmed).`,
          timestamp: new Date(),
        },
      ],
    });
  } catch (err) {
    await Promise.all(
      deducted.map((d) =>
        Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity } })
      )
    );
    throw err;
  }

  cart.items = [];
  await cart.save();

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    orders,
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('userId', 'name email')
    .lean();

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const ownerId = order.userId?._id ? order.userId._id.toString() : String(order.userId);
  if (ownerId !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to view this order.', 403);
  }

  res.status(200).json({
    success: true,
    order,
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  if (order.userId.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to cancel this order.', 403);
  }

  if (!['Placed', 'Confirmed'].includes(order.orderStatus)) {
    throw new AppError(
      `Orders in "${order.orderStatus}" status can no longer be cancelled.`,
      400
    );
  }

  order.orderStatus = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    note: 'Cancelled by customer; inventory restocked.',
    timestamp: new Date(),
  });
  await order.save();

  await Promise.all(
    order.itemsSnapshot.map((item) =>
      Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } })
    )
  );

  res.status(200).json({
    success: true,
    message: 'Order cancelled and stock restored.',
    order,
  });
});
