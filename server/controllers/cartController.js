import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateOrderTotals, getVariantPrice } from '../utils/pricing.js';

async function formatCartResponse(userId) {
  let cart = await Cart.findOne({ userId }).populate({
    path: 'items.productId',
    select: 'name slug price images stock status variants roastLevel origin',
  });

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  let dirty = false;
  const validItems = [];

  for (const item of cart.items) {
    if (!item.productId || item.productId.status !== 'active') {
      dirty = true;
      continue;
    }
    const freshPrice = getVariantPrice(item.productId.price, item.variant.bagSize);
    if (item.priceSnapshot !== freshPrice) {
      item.priceSnapshot = freshPrice;
      dirty = true;
    }
    validItems.push(item);
  }

  if (dirty) {
    cart.items = validItems;
    await cart.save();
  }

  const formattedItems = cart.items.map((item) => {
    const product = item.productId;
    return {
      _id: item._id,
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || '/images/products/espresso-blend.jpg',
      roastLevel: product.roastLevel,
      origin: product.origin,
      stock: product.stock,
      variant: item.variant,
      quantity: item.quantity,
      unitPrice: item.priceSnapshot,
      lineTotal: Math.round(item.priceSnapshot * item.quantity * 100) / 100,
    };
  });

  const totals = calculateOrderTotals(formattedItems);
  const itemCount = formattedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    _id: cart._id,
    items: formattedItems,
    totals,
    itemCount,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await formatCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    cart,
  });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, variant = {}, quantity = 1 } = req.body;
  const qty = Math.floor(Number(quantity));

  if (!productId || !Number.isFinite(qty) || qty < 1) {
    throw new AppError('Valid productId and quantity (>= 1) are required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new AppError('Product not found or currently unavailable.', 404);
  }
  if (product.stock < 1) {
    throw new AppError(`"${product.name}" is currently out of stock.`, 400);
  }

  const grindType = String(
    variant.grindType || product.variants?.grindTypes?.[0] || 'Whole Bean'
  ).trim();
  const bagSize = String(
    variant.bagSize || product.variants?.bagSizes?.[0] || '250g'
  ).trim();

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const existingItem = cart.items.find(
    (item) =>
      item.productId.toString() === product._id.toString() &&
      item.variant.grindType === grindType &&
      item.variant.bagSize === bagSize
  );

  const nextQty = existingItem ? existingItem.quantity + qty : qty;
  if (nextQty > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      400
    );
  }

  const unitPrice = getVariantPrice(product.price, bagSize);
  if (existingItem) {
    existingItem.quantity = nextQty;
    existingItem.priceSnapshot = unitPrice;
  } else {
    cart.items.push({
      productId: product._id,
      variant: { grindType, bagSize },
      quantity: nextQty,
      priceSnapshot: unitPrice,
    });
  }

  await cart.save();
  const formatted = await formatCartResponse(req.user._id);

  res.status(200).json({
    success: true,
    message: `Added "${product.name}" to your bag.`,
    cart: formatted,
  });
});

export const syncGuestCart = asyncHandler(async (req, res) => {
  const incomingItems = Array.isArray(req.body.items) ? req.body.items : [];
  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const skipped = [];

  for (const raw of incomingItems) {
    if (!raw?.productId) continue;
    const product = await Product.findById(raw.productId);
    if (!product || product.status !== 'active' || product.stock < 1) {
      skipped.push(raw.name || raw.productId);
      continue;
    }

    const grindType = String(
      raw.variant?.grindType || product.variants?.grindTypes?.[0] || 'Whole Bean'
    ).trim();
    const bagSize = String(
      raw.variant?.bagSize || product.variants?.bagSizes?.[0] || '250g'
    ).trim();
    const addQty = Math.max(1, Math.floor(Number(raw.quantity) || 1));

    const existing = cart.items.find(
      (item) =>
        item.productId.toString() === product._id.toString() &&
        item.variant.grindType === grindType &&
        item.variant.bagSize === bagSize
    );

    const cappedQty = Math.min(
      product.stock,
      existing ? existing.quantity + addQty : addQty
    );
    const unitPrice = getVariantPrice(product.price, bagSize);

    if (existing) {
      existing.quantity = cappedQty;
      existing.priceSnapshot = unitPrice;
    } else {
      cart.items.push({
        productId: product._id,
        variant: { grindType, bagSize },
        quantity: cappedQty,
        priceSnapshot: unitPrice,
      });
    }
  }

  await cart.save();
  const formatted = await formatCartResponse(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Cart synced successfully.',
    cart: formatted,
    ...(skipped.length ? { skipped } : {}),
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const quantity = Math.floor(Number(req.body.quantity));

  if (!Number.isFinite(quantity)) {
    throw new AppError('Valid numeric quantity is required.', 400);
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  if (quantity <= 0) {
    item.deleteOne();
    await cart.save();
    const formatted = await formatCartResponse(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Item removed from cart.',
      cart: formatted,
    });
  }

  const product = await Product.findById(item.productId);
  if (!product || product.status !== 'active') {
    item.deleteOne();
    await cart.save();
    throw new AppError('Product is no longer available and was removed from your bag.', 400);
  }

  if (quantity > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
      400
    );
  }

  item.quantity = quantity;
  item.priceSnapshot = getVariantPrice(product.price, item.variant.bagSize);
  await cart.save();

  const formatted = await formatCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Cart updated.',
    cart: formatted,
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new AppError('Cart item not found.', 404);
  }

  item.deleteOne();
  await cart.save();
  const formatted = await formatCartResponse(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Item removed from bag.',
    cart: formatted,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { items: [] } },
    { upsert: true }
  );
  const formatted = await formatCartResponse(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Bag cleared.',
    cart: formatted,
  });
});
