const NodeCache = require('node-cache');
const xss = require('xss');
const Event = require('../models/Event');
const { Review } = require('../models/index');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const cache = new NodeCache({ stdTTL: 300 }); // 5-minute TTL

// ─── XSS sanitize HTML description ────────────────────────────────────────────
const sanitizeHtml = (html) => xss(html, {
  whiteList: {
    p: [], strong: [], em: [], u: [], br: [], ul: [], ol: [], li: [],
    h2: [], h3: [], blockquote: ['style'], a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'width', 'height'],
  },
});

// ─── Discover Events (public, geo-based) ──────────────────────────────────────
exports.discoverEvents = catchAsync(async (req, res, next) => {
  const {
    lat, lng, radius = 50, city, category, minPrice, maxPrice,
    startDate, endDate, freeOnly, page = 1, limit = 12,
    sort = 'relevance', search,
  } = req.query;

  const filter = { status: 'approved', startDate: { $gte: new Date() } };
  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);
  const skip = (pageNum - 1) * limitNum;

  if (category) filter.category = category;
  if (freeOnly === 'true') filter['ticketTypes.price'] = 0;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter['ticketTypes.price'] = {};
    if (minPrice) filter['ticketTypes.price'].$gte = parseFloat(minPrice);
    if (maxPrice) filter['ticketTypes.price'].$lte = parseFloat(maxPrice);
  }
  if (startDate) filter.startDate.$gte = new Date(startDate);
  if (endDate) filter.startDate.$lte = new Date(endDate);

  let geoQuery = null;
  if (lat && lng) {
    geoQuery = {
      'venue.coordinates': {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseFloat(radius) * 1000,
        },
      },
    };
    Object.assign(filter, geoQuery);
  } else if (city) {
    filter['venue.city'] = { $regex: city, $options: 'i' };
  }

  // Sort
  let sortObj = {};
  if (sort === 'relevance') sortObj = { isFeatured: -1, popularityScore: -1, startDate: 1 };
  else if (sort === 'date') sortObj = { startDate: 1 };
  else if (sort === 'newest') sortObj = { createdAt: -1 };
  else if (sort === 'popular') sortObj = { popularityScore: -1 };

  let queryObj = { ...filter };

  // Full-text search
  if (search && search.trim()) {
    queryObj.$text = { $search: search.trim() };
    if (sort === 'relevance') sortObj = { score: { $meta: 'textScore' }, isFeatured: -1 };
  }

  const [events, total] = await Promise.all([
    Event.find(queryObj)
      .select('-description -rejectionReason -reminderSent24h -reminderSent2h')
      .populate('organizer', 'name avatar')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Event.countDocuments(queryObj),
  ]);

  // Increment view count asynchronously (fire and forget)
  if (events.length > 0) {
    const ids = events.map((e) => e._id);
    Event.updateMany({ _id: { $in: ids } }, { $inc: { views: 1 } }).catch(() => {});
  }

  res.status(200).json({
    success: true,
    data: { events },
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalItems: total,
      hasNextPage: pageNum < Math.ceil(total / limitNum),
    },
  });
});

// ─── Get Featured Events ──────────────────────────────────────────────────────
exports.getFeaturedEvents = catchAsync(async (req, res, next) => {
  const cacheKey = 'featured_events';
  const cached = cache.get(cacheKey);
  if (cached) return res.status(200).json({ success: true, data: { events: cached } });

  const events = await Event.find({
    status: 'approved',
    isFeatured: true,
    startDate: { $gte: new Date() },
    $or: [{ featuredUntil: { $gte: new Date() } }, { featuredUntil: null }],
  })
    .select('-description -rejectionReason')
    .populate('organizer', 'name avatar')
    .sort({ featuredUntil: 1, popularityScore: -1 })
    .limit(10)
    .lean();

  cache.set(cacheKey, events);
  res.status(200).json({ success: true, data: { events } });
});

// ─── Get Trending Events ──────────────────────────────────────────────────────
exports.getTrendingEvents = catchAsync(async (req, res, next) => {
  const { city } = req.query;
  const cacheKey = `trending_${city || 'all'}`;
  const cached = cache.get(cacheKey);
  if (cached) return res.status(200).json({ success: true, data: { events: cached } });

  const filter = { status: 'approved', startDate: { $gte: new Date() } };
  if (city) filter['venue.city'] = { $regex: city, $options: 'i' };

  const events = await Event.find(filter)
    .select('-description -rejectionReason')
    .populate('organizer', 'name avatar')
    .sort({ popularityScore: -1, views: -1 })
    .limit(12)
    .lean();

  cache.set(cacheKey, events, 600); // 10-min cache
  res.status(200).json({ success: true, data: { events } });
});

// ─── Get Categories with count ────────────────────────────────────────────────
exports.getCategories = catchAsync(async (req, res, next) => {
  const cacheKey = 'categories';
  const cached = cache.get(cacheKey);
  if (cached) return res.status(200).json({ success: true, data: { categories: cached } });

  const categories = await Event.aggregate([
    { $match: { status: 'approved', startDate: { $gte: new Date() } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  cache.set(cacheKey, categories, 600);
  res.status(200).json({ success: true, data: { categories } });
});

// ─── Get Cities ───────────────────────────────────────────────────────────────
exports.getCities = catchAsync(async (req, res, next) => {
  const cacheKey = 'active_cities';
  const cached = cache.get(cacheKey);
  if (cached) return res.status(200).json({ success: true, data: { cities: cached } });

  const cities = await Event.aggregate([
    { $match: { status: 'approved', startDate: { $gte: new Date() } } },
    { $group: { _id: '$venue.city', state: { $first: '$venue.state' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 50 },
  ]);

  cache.set(cacheKey, cities, 1800); // 30-min cache
  res.status(200).json({ success: true, data: { cities } });
});

// ─── Get Event by Slug ────────────────────────────────────────────────────────
exports.getEventBySlug = catchAsync(async (req, res, next) => {
  const { slug } = req.params;
  const event = await Event.findOne({ slug, status: 'approved' })
    .populate('organizer', 'name avatar email')
    .populate({
      path: 'organizer',
      populate: { path: 'organizerProfile', select: 'organizationName description logo rating reviewCount isVerified socialLinks' },
    })
    .lean();

  if (!event) return next(new AppError('Event not found', 404));

  // Increment view count asynchronously
  Event.findByIdAndUpdate(event._id, { $inc: { views: 1 } }).catch(() => {});

  // Check if user has saved this event
  let isSaved = false;
  if (req.user) {
    const user = await User.findById(req.user._id).select('savedEvents');
    isSaved = user.savedEvents.some((id) => id.toString() === event._id.toString());
  }

  // Get average rating summary
  const ratingStats = await Review.aggregate([
    { $match: { event: event._id, isHidden: false } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        fiveStars: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        fourStars: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        threeStars: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        twoStars: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        oneStar: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
      },
    },
  ]);

  // Related events (same city + category, excluding current)
  const relatedEvents = await Event.find({
    status: 'approved',
    _id: { $ne: event._id },
    'venue.city': event.venue.city,
    category: event.category,
    startDate: { $gte: new Date() },
  })
    .select('title slug coverImage startDate venue ticketTypes totalTicketsSold totalCapacity')
    .limit(4)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      event,
      isSaved,
      ratingStats: ratingStats[0] || null,
      relatedEvents,
    },
  });
});

// ─── Get Event Reviews ────────────────────────────────────────────────────────
exports.getEventReviews = catchAsync(async (req, res, next) => {
  const { slug } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const event = await Event.findOne({ slug }).select('_id');
  if (!event) return next(new AppError('Event not found', 404));

  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    Review.find({ event: event._id, isHidden: false })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Review.countDocuments({ event: event._id, isHidden: false }),
  ]);

  res.status(200).json({
    success: true,
    data: { reviews },
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalItems: total,
    },
  });
});

// ─── Write Review ─────────────────────────────────────────────────────────────
exports.writeReview = catchAsync(async (req, res, next) => {
  const { slug } = req.params;
  const { rating, title, body } = req.body;

  const event = await Event.findOne({ slug }).select('_id organizer startDate endDate status');
  if (!event) return next(new AppError('Event not found', 404));
  if (event.status !== 'completed' && event.startDate > new Date()) {
    return next(new AppError('Reviews can only be submitted after the event has taken place', 400));
  }

  // Check review window (7 days after endDate)
  const reviewDeadline = new Date(event.endDate);
  reviewDeadline.setDate(reviewDeadline.getDate() + 7);
  if (new Date() > reviewDeadline) {
    return next(new AppError('Review window has closed (7 days after event end)', 400));
  }

  // Check for existing review
  const existingReview = await Review.findOne({ event: event._id, user: req.user._id });
  if (existingReview) return next(new AppError('You have already reviewed this event', 400));

  // Verify attendee
  const Booking = require('../models/Booking');
  const booking = await Booking.findOne({
    event: event._id,
    user: req.user._id,
    paymentStatus: 'paid',
    bookingStatus: { $in: ['confirmed', 'attended'] },
  });

  const review = await Review.create({
    user: req.user._id,
    event: event._id,
    organizer: event.organizer,
    rating,
    title: title.trim(),
    body: body.trim(),
    isVerifiedAttendee: !!booking,
  });

  await review.populate('user', 'name avatar');
  res.status(201).json({ success: true, message: 'Review submitted successfully', data: { review } });
});

// ─── Full-text Search ─────────────────────────────────────────────────────────
exports.searchEvents = catchAsync(async (req, res, next) => {
  const { q, city, page = 1, limit = 12 } = req.query;
  if (!q || !q.trim()) return next(new AppError('Search query is required', 400));

  const pageNum = parseInt(page);
  const limitNum = Math.min(parseInt(limit), 50);
  const skip = (pageNum - 1) * limitNum;

  const filter = {
    $text: { $search: q.trim() },
    status: 'approved',
    startDate: { $gte: new Date() },
  };
  if (city) filter['venue.city'] = { $regex: city, $options: 'i' };

  const [events, total] = await Promise.all([
    Event.find(filter, { score: { $meta: 'textScore' } })
      .select('-description -rejectionReason')
      .populate('organizer', 'name avatar')
      .sort({ score: { $meta: 'textScore' }, popularityScore: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Event.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: { events, query: q },
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalItems: total,
    },
  });
});
