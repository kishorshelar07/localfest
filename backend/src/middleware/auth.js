const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── Protect Route (JWT verification) ─────────────────────────────────────────
exports.protect = catchAsync(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return next(new AppError('You must be logged in to access this resource', 401));

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired. Please refresh your token.', 401));
    }
    return next(new AppError('Invalid authentication token', 401));
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) return next(new AppError('User no longer exists', 401));
  if (user.isBanned) return next(new AppError('Your account has been suspended', 403));
  if (!user.isActive) return next(new AppError('Your account is inactive', 403));

  req.user = user;
  next();
});

// ─── Role-based access control ─────────────────────────────────────────────────
exports.restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError(`Access denied. ${roles.join(' or ')} role required.`, 403));
  }
  next();
};

// ─── Optional auth (attach user if token present, but don't fail if not) ─────
exports.optionalAuth = catchAsync(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && !user.isBanned) req.user = user;
  } catch {
    // Silently fail — optional auth
  }
  next();
});
