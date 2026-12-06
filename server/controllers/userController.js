import bcrypt from 'bcryptjs';
import { Address } from '../models/Address.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    user: req.user,
    addresses,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = req.body.email
    ? String(req.body.email).trim().toLowerCase()
    : undefined;

  if (name.length < 2) {
    throw new AppError('Name must be at least 2 characters.', 400);
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  user.name = name;

  if (email && email !== user.email) {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    const existing = await User.findOne({ email, _id: { $ne: user._id } });
    if (existing) {
      throw new AppError('Another account already uses that email.', 409);
    }
    user.email = email;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    addresses,
  });
});

export const createAddress = asyncHandler(async (req, res) => {
  const {
    fullName,
    phone,
    street,
    city,
    state,
    postalCode,
    country = 'India',
    isDefault = false,
  } = req.body;

  if (!fullName || !phone || !street || !city || !state || !postalCode || !country) {
    throw new AppError('All shipping address fields are required.', 400);
  }

  const existingCount = await Address.countDocuments({ userId: req.user._id });
  const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    userId: req.user._id,
    fullName: String(fullName).trim(),
    phone: String(phone).trim(),
    street: String(street).trim(),
    city: String(city).trim(),
    state: String(state).trim(),
    postalCode: String(postalCode).trim(),
    country: String(country).trim(),
    isDefault: shouldBeDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address saved.',
    address,
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  if (address.userId.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to modify this address.', 403);
  }

  const fields = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      const value = String(req.body[field]).trim();
      if (!value) throw new AppError(`${field} cannot be empty.`, 400);
      address[field] = value;
    }
  }

  if (req.body.isDefault === true) {
    await Address.updateMany(
      { userId: req.user._id, _id: { $ne: address._id } },
      { $set: { isDefault: false } }
    );
    address.isDefault = true;
  }

  await address.save();

  res.status(200).json({
    success: true,
    message: 'Address updated.',
    address,
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new AppError('Address not found.', 404);
  }
  if (address.userId.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to delete this address.', 403);
  }

  const wasDefault = address.isDefault;
  await address.deleteOne();

  if (wasDefault) {
    const nextAddress = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  res.status(200).json({
    success: true,
    message: 'Address removed.',
  });
});
