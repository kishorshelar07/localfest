const User = require('../models/User');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const OrganizerProfile = require('../models/OrganizerProfile');
const { Review, Payout, Notification } = require('../models/index');
const { sendEmail } = require('../config/mailer');
const { emailTemplates } = require('../utils/emailTemplates');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── Platform Dashboard ───────────────────────────────────────────────────────
exports.getDashboard = catchAsync(async (req, res, next) => {
  const [totalUsers, totalEvents, totalBookings, revenueStats, pendingApprovals, pendingEvents] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Event.countDocuments(),
    Booking.countDocuments({ paymentStatus: 'paid' }),
    Booking.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, platformRevenue: { $sum: '$platformFee' } } },
    ]),
    OrganizerProfile.countDocuments({ applicationStatus: 'pending' }),
    Event.countDocuments({ status: 'pending_approval' }),
  ]);

  // Weekly revenue chart (last 8 weeks)
  const weeklyRevenue = await Booking.aggregate([
    { $match: { paymentStatus: 'paid', createdAt: { $gte: new Date(Date.now() - 56 * 24 * 60 * 60 * 1000) } } },
    { $group: { _id: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, bookings: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  // Category distribution
  const categoryStats = await Event.aggregate([
    { $match: { status: 'approved' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        totalEvents,
        totalBookings,
        totalRevenue: revenueStats[0]?.totalRevenue || 0,
        platformRevenue: revenueStats[0]?.platformRevenue || 0,
        pendingApprovals,
        pendingEvents,
      },
      weeklyRevenue,
      categoryStats,
    },
  });
});

// ─── User Management ──────────────────────────────────────────────────────────
exports.getUsers = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20, role, search, isBanned } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const filter = {};
  if (role) filter.role = role;
  if (isBanned !== undefined) filter.isBanned = isBanned === 'true';
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];

  const [users, total] = await Promise.all([
    User.find(filter).select('-password -refreshTokens -emailOtp').sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { users },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.banUser = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found', 404));
  if (user.role === 'admin') return next(new AppError('Cannot ban admin users', 403));
  user.isBanned = true;
  user.banReason = reason || 'Violation of terms of service';
  await user.save({ validateBeforeSave: false });
  res.status(200).json({ success: true, message: 'User banned' });
});

exports.unbanUser = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.params.id, { isBanned: false, banReason: undefined });
  res.status(200).json({ success: true, message: 'User unbanned' });
});

// ─── Organizer Applications ───────────────────────────────────────────────────
exports.getOrganizerApplications = catchAsync(async (req, res, next) => {
  const { status = 'pending', page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const [applications, total] = await Promise.all([
    OrganizerProfile.find({ applicationStatus: status })
      .populate('userId', 'name email avatar createdAt')
      .sort({ applicationSubmittedAt: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    OrganizerProfile.countDocuments({ applicationStatus: status }),
  ]);

  res.status(200).json({
    success: true,
    data: { applications },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.approveOrganizer = catchAsync(async (req, res, next) => {
  const profile = await OrganizerProfile.findById(req.params.id).populate('userId', 'name email');
  if (!profile) return next(new AppError('Application not found', 404));

  profile.applicationStatus = 'approved';
  profile.approvedAt = new Date();
  profile.approvedBy = req.user._id;
  await profile.save();

  await Notification.create({
    user: profile.userId._id,
    type: 'organizer_approved',
    title: 'Application Approved! 🎉',
    message: 'Your organizer application has been approved. Start creating events!',
  });

  await sendEmail({
    to: profile.userId.email,
    subject: 'Your LocalFest organizer application is approved!',
    html: emailTemplates.organizerApproved(profile.userId.name, profile.organizationName),
  });

  res.status(200).json({ success: true, message: 'Organizer application approved' });
});

exports.rejectOrganizer = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  if (!reason) return next(new AppError('Rejection reason is required', 400));

  const profile = await OrganizerProfile.findById(req.params.id).populate('userId', 'name email');
  if (!profile) return next(new AppError('Application not found', 404));

  profile.applicationStatus = 'rejected';
  profile.applicationRejectionReason = reason;
  await profile.save();

  await User.findByIdAndUpdate(profile.userId._id, { role: 'attendee' });

  await Notification.create({
    user: profile.userId._id,
    type: 'organizer_rejected',
    title: 'Application Update',
    message: `Your organizer application was not approved. Reason: ${reason}`,
  });

  await sendEmail({
    to: profile.userId.email,
    subject: 'Update on your LocalFest organizer application',
    html: emailTemplates.organizerRejected(profile.userId.name, reason),
  });

  res.status(200).json({ success: true, message: 'Organizer application rejected' });
});

// ─── Event Management ─────────────────────────────────────────────────────────
exports.getEvents = catchAsync(async (req, res, next) => {
  const { status, page = 1, limit = 20, city, category } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const filter = {};
  if (status) filter.status = status;
  if (city) filter['venue.city'] = { $regex: city, $options: 'i' };
  if (category) filter.category = category;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select('-description')
      .populate('organizer', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Event.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { events },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.approveEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id).populate('organizer', 'name email');
  if (!event) return next(new AppError('Event not found', 404));
  if (event.status !== 'pending_approval') return next(new AppError('Event is not pending approval', 400));

  event.status = 'approved';
  event.approvedAt = new Date();
  event.approvedBy = req.user._id;
  await event.save();

  await Notification.create({
    user: event.organizer._id,
    type: 'event_approved',
    title: 'Event Approved! 🎉',
    message: `"${event.title}" is now live on LocalFest!`,
    data: { eventSlug: event.slug },
  });

  res.status(200).json({ success: true, message: 'Event approved and published' });
});

exports.rejectEvent = catchAsync(async (req, res, next) => {
  const { reason } = req.body;
  if (!reason) return next(new AppError('Rejection reason is required', 400));

  const event = await Event.findById(req.params.id).populate('organizer', 'name email');
  if (!event) return next(new AppError('Event not found', 404));

  event.status = 'rejected';
  event.rejectionReason = reason;
  await event.save();

  await Notification.create({
    user: event.organizer._id,
    type: 'event_rejected',
    title: 'Event Needs Changes',
    message: `"${event.title}" requires updates before publishing. Reason: ${reason}`,
  });

  res.status(200).json({ success: true, message: 'Event rejected with reason' });
});

exports.featureEvent = catchAsync(async (req, res, next) => {
  const { isFeatured, featuredUntil } = req.body;
  const event = await Event.findById(req.params.id);
  if (!event) return next(new AppError('Event not found', 404));

  event.isFeatured = isFeatured !== false;
  event.featuredUntil = featuredUntil ? new Date(featuredUntil) : null;
  await event.save();

  res.status(200).json({ success: true, message: `Event ${event.isFeatured ? 'featured' : 'unfeatured'}` });
});

// ─── Payout Management ────────────────────────────────────────────────────────
exports.getPayouts = catchAsync(async (req, res, next) => {
  const { status, page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const filter = {};
  if (status) filter.status = status;

  const [payouts, total] = await Promise.all([
    Payout.find(filter)
      .populate('organizer', 'name email')
      .populate('events', 'title')
      .sort({ requestedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Payout.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { payouts },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.processPayout = catchAsync(async (req, res, next) => {
  const { transactionId, notes } = req.body;
  const payout = await Payout.findById(req.params.id).populate('organizer', 'name email');
  if (!payout) return next(new AppError('Payout not found', 404));
  if (payout.status === 'completed') return next(new AppError('Payout already processed', 400));

  payout.status = 'completed';
  payout.processedAt = new Date();
  payout.processedBy = req.user._id;
  payout.transactionId = transactionId;
  payout.notes = notes;
  await payout.save();

  await Notification.create({
    user: payout.organizer._id,
    type: 'payout_processed',
    title: 'Payout Processed! 💰',
    message: `₹${payout.payableAmount.toLocaleString('en-IN')} has been transferred to your account.`,
  });

  await sendEmail({
    to: payout.organizer.email,
    subject: 'LocalFest Payout Processed',
    html: emailTemplates.payoutProcessed(payout.organizer.name, payout.payableAmount, transactionId),
  });

  res.status(200).json({ success: true, message: 'Payout marked as processed' });
});

// ─── Review Moderation ────────────────────────────────────────────────────────
exports.getReviews = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const [reviews, total] = await Promise.all([
    Review.find()
      .populate('user', 'name email')
      .populate('event', 'title slug')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Review.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    data: { reviews },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

exports.deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) return next(new AppError('Review not found', 404));
  await review.deleteOne();
  res.status(200).json({ success: true, message: 'Review deleted' });
});
