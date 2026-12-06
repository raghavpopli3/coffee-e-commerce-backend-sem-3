import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAuthToken } from '../utils/jwt.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2) {
    throw new AppError('Full name must be at least 2 characters.', 400);
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with that email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'customer',
  });

  const token = signAuthToken(user);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken(user);
  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError('No account found for that email address.', 404);
  }

  const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  user.resetToken = resetCode;
  user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  res.status(200).json({
    success: true,
    message:
      'Simulated password reset code generated (capstone demo mode — no external email sent).',
    simulatedResetCode: resetCode,
    expiresInMinutes: 15,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const resetCode = String(req.body.resetCode || '').trim().toUpperCase();
  const newPassword = String(req.body.newPassword || '');

  if (!EMAIL_REGEX.test(email) || !resetCode) {
    throw new AppError('Email and reset verification code are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const user = await User.findOne({ email }).select('+resetToken +resetTokenExpiresAt');
  if (!user || !user.resetToken || !user.resetTokenExpiresAt) {
    throw new AppError('No active password reset request found for this account.', 400);
  }

  if (user.resetTokenExpiresAt.getTime() < Date.now()) {
    throw new AppError('Reset code has expired. Please request a new code.', 400);
  }

  if (user.resetToken !== resetCode) {
    throw new AppError('Invalid password reset code.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetToken = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully. You may now sign in with your new password.',
  });
});
