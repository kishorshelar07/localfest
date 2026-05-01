const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const OrganizerProfile = require('../models/OrganizerProfile');
const { Notification } = require('../models/index');
const { deleteFromCloudinary } = require('../config/cloudinary');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── Get Profile ──────────────────────────────────────────────────────────────
exports.getProfile = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate('organizerProfile');
  res.status(200).json({ success: true, data: { user } });
});

// ─── Update Profile ───────────────────────────────────────────────────────────
exports.updateProfile = catchAsync(async (req, res, next) => {
  const { name, phone, city, state } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name.trim();
  if (phone) user.phone = phone;
  if (city) user.location.city = city;
  if (state) user.location.state = state;

  if (req.file) {
    if (user.avatar?.publicId) await deleteFromCloudinary(user.avatar.publicId);
    user.avatar = { url: req.file.path, publicId: req.file.filename };
  }

  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: 'Profile updated', data: { user } });
});

// ─── Change Password ──────────────────────────────────────────────────────────
exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect', 400));
  }
  user.password = newPassword;
  await user.save();
  res.status(200).json({ success: true, message: 'Password changed successfully' });
});

// ─── Saved Events ─────────────────────────────────────────────────────────────
exports.getSavedEvents = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 12 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);

  const user = await User.findById(req.user._id).select('savedEvents');
  const total = user.savedEvents.length;
  const savedIds = user.savedEvents.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  const events = await Event.find({ _id: { $in: savedIds }, status: 'approved' })
    .select('-description')
    .populate('organizer', 'name')
    .lean();

  res.status(200).json({
    success: true,
    data: { events },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.saveEvent = catchAsync(async (req, res, next) => {
  const { eventId } = req.params;
  const event = await Event.findById(eventId);
  if (!event) return next(new AppError('Event not found', 404));

  const user = await User.findById(req.user._id).select('savedEvents');
  if (user.savedEvents.includes(eventId)) {
    return res.status(200).json({ success: true, message: 'Event already saved', data: { saved: true } });
  }

  await User.findByIdAndUpdate(req.user._id, { $addToSet: { savedEvents: eventId } });
  await Event.findByIdAndUpdate(eventId, { $inc: { wishlistCount: 1 } });

  res.status(200).json({ success: true, message: 'Event saved', data: { saved: true } });
});

exports.unsaveEvent = catchAsync(async (req, res, next) => {
  const { eventId } = req.params;
  await User.findByIdAndUpdate(req.user._id, { $pull: { savedEvents: eventId } });
  await Event.findByIdAndUpdate(eventId, { $inc: { wishlistCount: -1 } });
  res.status(200).json({ success: true, message: 'Event removed from saved', data: { saved: false } });
});

// ─── My Bookings ──────────────────────────────────────────────────────────────
exports.getMyBookings = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, status } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);

  const filter = { user: req.user._id };
  if (status) filter.bookingStatus = status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('event', 'title slug coverImage startDate startTime venue status')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { bookings },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

// ─── Notifications ────────────────────────────────────────────────────────────
exports.getNotifications = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Notification.countDocuments({ user: req.user._id }),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    data: { notifications, unreadCount },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.markAllNotificationsRead = catchAsync(async (req, res, next) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
  res.status(200).json({ success: true, message: 'All notifications marked as read' });
});

// ─── Apply as Organizer ───────────────────────────────────────────────────────
exports.applyAsOrganizer = catchAsync(async (req, res, next) => {
  const { organizationName, description, website, socialLinks } = req.body;

  const existing = await OrganizerProfile.findOne({ userId: req.user._id });
  if (existing) {
    if (existing.applicationStatus === 'pending') return next(new AppError('Your application is already under review', 400));
    if (existing.applicationStatus === 'approved') return next(new AppError('You are already an approved organizer', 400));
  }

  if (existing) {
    existing.organizationName = organizationName;
    existing.description = description;
    existing.website = website;
    existing.socialLinks = socialLinks;
    existing.applicationStatus = 'pending';
    existing.applicationRejectionReason = undefined;
    existing.applicationSubmittedAt = new Date();
    await existing.save();
  } else {
    await OrganizerProfile.create({
      userId: req.user._id,
      organizationName,
      description,
      website,
      socialLinks,
    });
  }

  await User.findByIdAndUpdate(req.user._id, { role: 'organizer' });

  res.status(201).json({
    success: true,
    message: 'Organizer application submitted. Admin will review within 2-3 business days.',
  });
});
