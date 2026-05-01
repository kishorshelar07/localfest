const xss = require('xss');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const OrganizerProfile = require('../models/OrganizerProfile');
const { Review, Payout, Notification } = require('../models/index');
const User = require('../models/User');
const { deleteFromCloudinary } = require('../config/cloudinary');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
exports.getDashboard = catchAsync(async (req, res, next) => {
  const organizerId = req.user._id;

  const [totalEvents, upcomingEvents, totalBookings, revenueStats, profile] = await Promise.all([
    Event.countDocuments({ organizer: organizerId }),
    Event.countDocuments({ organizer: organizerId, status: 'approved', startDate: { $gte: new Date() } }),
    Booking.countDocuments({ event: { $in: await Event.find({ organizer: organizerId }).distinct('_id') }, paymentStatus: 'paid' }),
    Booking.aggregate([
      { $match: { event: { $in: await Event.find({ organizer: organizerId }).distinct('_id') }, paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$organizerAmount' }, totalTickets: { $sum: { $sum: '$tickets.quantity' } } } },
    ]),
    OrganizerProfile.findOne({ userId: organizerId }),
  ]);

  const recentBookings = await Booking.find({
    event: { $in: await Event.find({ organizer: organizerId }).distinct('_id') },
    paymentStatus: 'paid',
  })
    .populate('event', 'title startDate')
    .populate('user', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalEvents,
        upcomingEvents,
        totalBookings,
        totalRevenue: revenueStats[0]?.totalRevenue || 0,
        totalTicketsSold: revenueStats[0]?.totalTickets || 0,
        rating: profile?.rating || 0,
        reviewCount: profile?.reviewCount || 0,
      },
      recentBookings,
    },
  });
});

// ─── Get My Events ────────────────────────────────────────────────────────────
exports.getMyEvents = catchAsync(async (req, res, next) => {
  const { status, page = 1, limit = 10 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);

  const filter = { organizer: req.user._id };
  if (status) filter.status = status;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select('-description')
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

// ─── Create Event ─────────────────────────────────────────────────────────────
exports.createEvent = catchAsync(async (req, res, next) => {
  const profile = await OrganizerProfile.findOne({ userId: req.user._id });
  if (!profile || profile.applicationStatus !== 'approved') {
    return next(new AppError('Your organizer application must be approved before creating events', 403));
  }

  const eventData = { ...req.body, organizer: req.user._id };

  // Sanitize HTML description
  if (eventData.description) {
    eventData.description = xss(eventData.description);
  }

  // Handle uploaded files
  if (req.files) {
    if (req.files.coverImage) {
      eventData.coverImage = {
        url: req.files.coverImage[0].path,
        publicId: req.files.coverImage[0].filename,
      };
    }
    if (req.files.images) {
      eventData.images = req.files.images.map((f) => ({ url: f.path, publicId: f.filename }));
    }
  }

  const event = await Event.create(eventData);
  res.status(201).json({ success: true, message: 'Event created as draft', data: { event } });
});

// ─── Update Event ─────────────────────────────────────────────────────────────
exports.updateEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) return next(new AppError('Event not found', 404));

  if (!['draft', 'rejected'].includes(event.status)) {
    return next(new AppError('Only draft or rejected events can be edited', 400));
  }

  if (req.body.description) req.body.description = xss(req.body.description);

  // Handle new uploads
  if (req.files?.coverImage) {
    if (event.coverImage?.publicId) await deleteFromCloudinary(event.coverImage.publicId);
    req.body.coverImage = { url: req.files.coverImage[0].path, publicId: req.files.coverImage[0].filename };
  }
  if (req.files?.images) {
    for (const img of event.images) await deleteFromCloudinary(img.publicId);
    req.body.images = req.files.images.map((f) => ({ url: f.path, publicId: f.filename }));
  }

  Object.assign(event, req.body);
  await event.save();
  res.status(200).json({ success: true, message: 'Event updated', data: { event } });
});

// ─── Submit Event for Approval ────────────────────────────────────────────────
exports.submitEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) return next(new AppError('Event not found', 404));
  if (!['draft', 'rejected'].includes(event.status)) {
    return next(new AppError('Only draft or rejected events can be submitted', 400));
  }
  if (!event.coverImage?.url) return next(new AppError('Cover image is required before submitting', 400));
  if (event.ticketTypes.length === 0) return next(new AppError('At least one ticket type is required', 400));

  event.status = 'pending_approval';
  await event.save();
  res.status(200).json({ success: true, message: 'Event submitted for admin approval' });
});

// ─── Cancel Event ─────────────────────────────────────────────────────────────
exports.cancelEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) return next(new AppError('Event not found', 404));
  if (!['approved'].includes(event.status)) return next(new AppError('Only approved events can be cancelled', 400));

  event.status = 'cancelled';
  await event.save();

  // Notify all attendees
  const bookings = await Booking.find({ event: event._id, paymentStatus: 'paid', bookingStatus: 'confirmed' })
    .populate('user', 'email name');

  const notificationPromises = bookings.map((b) => Promise.all([
    Notification.create({
      user: b.user._id,
      type: 'event_cancelled',
      title: 'Event Cancelled',
      message: `"${event.title}" has been cancelled by the organizer.`,
      data: { eventId: event._id },
    }),
    // sendEmail({ to: b.user.email, subject: `Event Cancelled: ${event.title}`, html: emailTemplates.eventCancelled(...) })
  ]));

  await Promise.allSettled(notificationPromises);
  res.status(200).json({ success: true, message: 'Event cancelled. All attendees have been notified.' });
});

// ─── Get Event Attendees ──────────────────────────────────────────────────────
exports.getAttendees = catchAsync(async (req, res, next) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id }).select('_id title');
  if (!event) return next(new AppError('Event not found', 404));

  const { page = 1, limit = 20, search } = req.query;
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 100);

  const bookingFilter = { event: event._id, paymentStatus: 'paid' };

  const [bookings, total] = await Promise.all([
    Booking.find(bookingFilter)
      .populate('user', 'name email phone avatar')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(bookingFilter),
  ]);

  const scannedCount = await Booking.aggregate([
    { $match: bookingFilter },
    { $unwind: '$tickets' },
    { $match: { 'tickets.isScanned': true } },
    { $count: 'total' },
  ]);

  res.status(200).json({
    success: true,
    data: { attendees: bookings, checkedInCount: scannedCount[0]?.total || 0 },
    pagination: { currentPage: pageNum, totalPages: Math.ceil(total / limitNum), totalItems: total },
  });
});

// ─── QR Check-in ─────────────────────────────────────────────────────────────
exports.checkIn = catchAsync(async (req, res, next) => {
  const { qrCode } = req.body;
  const { id: eventId } = req.params;

  const event = await Event.findOne({ _id: eventId, organizer: req.user._id }).select('_id title status startDate');
  if (!event) return next(new AppError('Event not found', 404));
  if (event.status !== 'approved') return next(new AppError('Event is not active', 400));

  // Find booking with this QR code
  const booking = await Booking.findOne({
    event: eventId,
    'tickets.qrCode': qrCode,
    paymentStatus: 'paid',
  }).populate('user', 'name email avatar');

  if (!booking) {
    return res.status(400).json({ success: false, message: 'Invalid QR code. Not found for this event.' });
  }

  const ticket = booking.tickets.find((t) => t.qrCode === qrCode);
  if (ticket.isScanned) {
    return res.status(400).json({
      success: false,
      message: `Already checked in at ${new Date(ticket.scannedAt).toLocaleTimeString('en-IN')}`,
      data: { attendee: { name: booking.user.name, avatar: booking.user.avatar }, scannedAt: ticket.scannedAt },
    });
  }

  // Mark as scanned
  await Booking.updateOne(
    { _id: booking._id, 'tickets.qrCode': qrCode },
    { $set: { 'tickets.$.isScanned': true, 'tickets.$.scannedAt': new Date(), bookingStatus: 'attended' } }
  );

  res.status(200).json({
    success: true,
    message: `Welcome, ${booking.user.name}! ✓`,
    data: {
      attendee: { name: booking.user.name, email: booking.user.email, avatar: booking.user.avatar },
      ticketType: ticket.ticketTypeName,
      bookingId: booking.bookingId,
    },
  });
});

// ─── Event Analytics ──────────────────────────────────────────────────────────
exports.getEventAnalytics = catchAsync(async (req, res, next) => {
  const event = await Event.findOne({ _id: req.params.id, organizer: req.user._id });
  if (!event) return next(new AppError('Event not found', 404));

  const [revenueData, ticketBreakdown, dailySales] = await Promise.all([
    Booking.aggregate([
      { $match: { event: event._id, paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, organizerRevenue: { $sum: '$organizerAmount' }, platformFee: { $sum: '$platformFee' }, totalBookings: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { event: event._id, paymentStatus: 'paid' } },
      { $unwind: '$tickets' },
      { $group: { _id: '$tickets.ticketTypeName', quantity: { $sum: '$tickets.quantity' }, revenue: { $sum: { $multiply: ['$tickets.price', '$tickets.quantity'] } } } },
    ]),
    Booking.aggregate([
      { $match: { event: event._id, paymentStatus: 'paid' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const scannedCount = await Booking.aggregate([
    { $match: { event: event._id, paymentStatus: 'paid' } },
    { $unwind: '$tickets' },
    { $match: { 'tickets.isScanned': true } },
    { $count: 'total' },
  ]);

  res.status(200).json({
    success: true,
    data: {
      event: { title: event.title, totalCapacity: event.totalCapacity, totalTicketsSold: event.totalTicketsSold },
      revenue: revenueData[0] || { totalRevenue: 0, organizerRevenue: 0, platformFee: 0, totalBookings: 0 },
      ticketBreakdown,
      dailySales,
      checkInStats: {
        scanned: scannedCount[0]?.total || 0,
        total: event.totalTicketsSold,
        rate: event.totalTicketsSold > 0 ? Math.round((scannedCount[0]?.total || 0) / event.totalTicketsSold * 100) : 0,
      },
    },
  });
});

// ─── Request Payout ───────────────────────────────────────────────────────────
exports.requestPayout = catchAsync(async (req, res, next) => {
  const { eventIds } = req.body;

  const profile = await OrganizerProfile.findOne({ userId: req.user._id });
  if (!profile) return next(new AppError('Organizer profile not found', 404));

  // Find completed events that haven't been paid out
  const events = await Event.find({
    _id: { $in: eventIds },
    organizer: req.user._id,
    status: 'completed',
  });

  if (events.length === 0) return next(new AppError('No completed events found for payout', 400));

  // Check no pending payout for these events
  const { Payout } = require('../models/index');
  const existingPayout = await Payout.findOne({
    events: { $in: eventIds },
    status: { $in: ['pending', 'processing'] },
  });
  if (existingPayout) return next(new AppError('A payout request already exists for some of these events', 400));

  // Calculate payout amount
  const bookings = await Booking.find({
    event: { $in: eventIds },
    paymentStatus: 'paid',
  });

  const totalAmount = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const platformFee = bookings.reduce((sum, b) => sum + b.platformFee, 0);
  const payableAmount = bookings.reduce((sum, b) => sum + b.organizerAmount, 0);

  if (payableAmount === 0) return next(new AppError('No revenue available for payout', 400));

  const payout = await Payout.create({
    organizer: req.user._id,
    events: eventIds,
    bookings: bookings.map((b) => b._id),
    totalAmount,
    platformFee,
    payableAmount,
    paymentDetails: profile.getSafeBankDetails(),
  });

  res.status(201).json({
    success: true,
    message: 'Payout request submitted. Admin will process within 3-5 business days.',
    data: { payout },
  });
});

// ─── Update Organizer Profile ─────────────────────────────────────────────────
exports.updateProfile = catchAsync(async (req, res, next) => {
  const { organizationName, description, website, socialLinks, bankDetails } = req.body;

  let profile = await OrganizerProfile.findOne({ userId: req.user._id });
  if (!profile) return next(new AppError('Organizer profile not found', 404));

  if (organizationName) profile.organizationName = organizationName;
  if (description) profile.description = description;
  if (website) profile.website = website;
  if (socialLinks) profile.socialLinks = { ...profile.socialLinks, ...socialLinks };
  if (bankDetails) profile.setBankDetails(bankDetails);

  if (req.file) {
    if (profile.logo?.publicId) await deleteFromCloudinary(profile.logo.publicId);
    profile.logo = { url: req.file.path, publicId: req.file.filename };
  }

  await profile.save();
  res.status(200).json({ success: true, message: 'Profile updated', data: { profile } });
});
