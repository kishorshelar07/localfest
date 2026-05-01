const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendEmail } = require('../config/mailer');
const { Notification } = require('../models/index');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const { emailTemplates } = require('../utils/emailTemplates');

// ─── Token Generation ──────────────────────────────────────────────────────────
const generateTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  });
  return { accessToken, refreshToken };
};

const setRefreshCookie = (res, refreshToken) => {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// ─── Register ──────────────────────────────────────────────────────────────────
exports.register = catchAsync(async (req, res, next) => {
  const { name, email, password, phone, city, state } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists', 400));
  }

  const user = new User({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    phone,
    location: { city, state },
  });

  const otp = user.generateEmailOtp();
  await user.save();

  // Send verification OTP
  await sendEmail({
    to: user.email,
    subject: 'Verify your LocalFest account',
    html: emailTemplates.otpVerification(user.name, otp),
  });

  res.status(201).json({
    success: true,
    message: 'Account created! Please check your email for the verification OTP.',
    data: { userId: user._id, email: user.email },
  });
});

// ─── Verify Email OTP ─────────────────────────────────────────────────────────
exports.verifyEmail = catchAsync(async (req, res, next) => {
  const { userId, otp } = req.body;

  const user = await User.findById(userId).select('+emailOtp +emailOtpExpires +otpAttempts');
  if (!user) return next(new AppError('User not found', 404));

  if (user.isEmailVerified) {
    return next(new AppError('Email is already verified', 400));
  }

  // Check attempts (max 5)
  if (user.otpAttempts >= 5) {
    return next(new AppError('Too many failed attempts. Please request a new OTP.', 429));
  }

  if (!user.emailOtp || !user.emailOtpExpires || user.emailOtpExpires < new Date()) {
    return next(new AppError('OTP has expired. Please request a new one.', 400));
  }

  const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
  if (hashedOtp !== user.emailOtp) {
    user.otpAttempts += 1;
    await user.save({ validateBeforeSave: false });
    return next(new AppError(`Invalid OTP. ${5 - user.otpAttempts} attempts remaining.`, 400));
  }

  user.isEmailVerified = true;
  user.emailOtp = undefined;
  user.emailOtpExpires = undefined;
  user.otpAttempts = 0;
  await user.save({ validateBeforeSave: false });

  const { accessToken, refreshToken } = generateTokens(user._id);
  const hashedRefresh = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: hashedRefresh } });

  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Email verified successfully! Welcome to LocalFest.',
    data: {
      accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        location: user.location,
      },
    },
  });
});

// ─── Resend OTP ───────────────────────────────────────────────────────────────
exports.resendOtp = catchAsync(async (req, res, next) => {
  const { userId } = req.body;

  const user = await User.findById(userId).select('+emailOtp +emailOtpExpires');
  if (!user) return next(new AppError('User not found', 404));
  if (user.isEmailVerified) return next(new AppError('Email is already verified', 400));

  // Rate limit: 1 OTP per 60 seconds
  if (user.emailOtpExpires && user.emailOtpExpires > new Date(Date.now() - 9 * 60 * 1000)) {
    return next(new AppError('Please wait before requesting another OTP', 429));
  }

  const otp = user.generateEmailOtp();
  await user.save({ validateBeforeSave: false });

  await sendEmail({
    to: user.email,
    subject: 'Your new LocalFest OTP',
    html: emailTemplates.otpVerification(user.name, otp),
  });

  res.status(200).json({
    success: true,
    message: 'New OTP sent to your email.',
    data: { userId: user._id },
  });
});

// ─── Login ────────────────────────────────────────────────────────────────────
exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password', 401));
  }

  if (user.isBanned) {
    return next(new AppError(`Your account has been suspended. Reason: ${user.banReason || 'Violation of terms'}`, 403));
  }

  if (!user.isEmailVerified) {
    // Resend OTP for unverified users
    const otp = user.generateEmailOtp();
    await user.save({ validateBeforeSave: false });
    await sendEmail({
      to: user.email,
      subject: 'Verify your LocalFest account',
      html: emailTemplates.otpVerification(user.name, otp),
    });
    return res.status(403).json({
      success: false,
      message: 'Please verify your email first. A new OTP has been sent.',
      data: { requiresVerification: true, userId: user._id },
    });
  }

  const { accessToken, refreshToken } = generateTokens(user._id);
  const hashedRefresh = crypto.createHash('sha256').update(refreshToken).digest('hex');

  // Keep max 5 refresh tokens (remove oldest)
  const tokens = user.refreshTokens || [];
  if (tokens.length >= 5) tokens.shift();
  tokens.push(hashedRefresh);

  user.refreshTokens = tokens;
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: {
      accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        location: user.location,
        phone: user.phone,
      },
    },
  });
});

// ─── Refresh Token ────────────────────────────────────────────────────────────
exports.refreshToken = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) return next(new AppError('No refresh token', 401));

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    return next(new AppError('Invalid or expired refresh token', 401));
  }

  const hashedToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const user = await User.findById(decoded.id).select('+refreshTokens');

  if (!user || !user.refreshTokens?.includes(hashedToken)) {
    return next(new AppError('Refresh token revoked. Please login again.', 401));
  }

  if (user.isBanned) return next(new AppError('Account suspended', 403));

  // Rotate refresh token
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);
  const hashedNew = crypto.createHash('sha256').update(newRefreshToken).digest('hex');

  // Replace old token with new one
  const tokenIndex = user.refreshTokens.indexOf(hashedToken);
  user.refreshTokens[tokenIndex] = hashedNew;
  await user.save({ validateBeforeSave: false });

  setRefreshCookie(res, newRefreshToken);

  res.status(200).json({
    success: true,
    data: { accessToken },
  });
});

// ─── Logout ───────────────────────────────────────────────────────────────────
exports.logout = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.cookies;

  if (refreshToken) {
    const hashedToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await User.findByIdAndUpdate(req.user._id, { $pull: { refreshTokens: hashedToken } });
  }

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  });

  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// ─── Forgot Password ──────────────────────────────────────────────────────────
exports.forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always return success to prevent email enumeration
  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account with this email exists, you will receive a reset link.',
    });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset your LocalFest password',
    html: emailTemplates.passwordReset(user.name, resetUrl),
  });

  res.status(200).json({
    success: true,
    message: 'Password reset link sent to your email.',
  });
});

// ─── Reset Password ───────────────────────────────────────────────────────────
exports.resetPassword = catchAsync(async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires +refreshTokens');

  if (!user) return next(new AppError('Invalid or expired reset token', 400));

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = []; // Invalidate all sessions
  await user.save();

  res.clearCookie('refreshToken');
  res.status(200).json({
    success: true,
    message: 'Password reset successfully. Please login with your new password.',
  });
});

// ─── Get Me ───────────────────────────────────────────────────────────────────
exports.getMe = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate('organizerProfile');
  res.status(200).json({ success: true, data: { user } });
});
