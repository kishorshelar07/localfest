// ═══════════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════════════════
const authRouter = require('express').Router();
const authCtrl = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerValidator, loginValidator, verifyOtpValidator, forgotPasswordValidator, resetPasswordValidator } = require('../validators/auth.validator');
const { body } = require('express-validator');

authRouter.post('/register', registerValidator, validate, authCtrl.register);
authRouter.post('/verify-email', verifyOtpValidator, validate, authCtrl.verifyEmail);
authRouter.post('/resend-otp', [body('userId').notEmpty().isMongoId()], validate, authCtrl.resendOtp);
authRouter.post('/login', loginValidator, validate, authCtrl.login);
authRouter.post('/refresh', authCtrl.refreshToken);
authRouter.post('/logout', protect, authCtrl.logout);
authRouter.post('/forgot-password', forgotPasswordValidator, validate, authCtrl.forgotPassword);
authRouter.post('/reset-password/:token', resetPasswordValidator, validate, authCtrl.resetPassword);
authRouter.get('/me', protect, authCtrl.getMe);

module.exports.authRouter = authRouter;

// ═══════════════════════════════════════════════════════════════════════
// USER ROUTES
// ═══════════════════════════════════════════════════════════════════════
const userRouter = require('express').Router();
const userCtrl = require('../controllers/user.controller');
const { uploadAvatar } = require('../config/cloudinary');
const { body: userBody } = require('express-validator');

userRouter.use(protect);
userRouter.get('/profile', userCtrl.getProfile);
userRouter.put('/profile', uploadAvatar.single('avatar'), userCtrl.updateProfile);
userRouter.put('/change-password', [
  userBody('currentPassword').notEmpty(),
  userBody('newPassword').isLength({ min: 8 }).matches(/[A-Z]/).matches(/[0-9]/),
], validate, userCtrl.changePassword);
userRouter.get('/saved-events', userCtrl.getSavedEvents);
userRouter.post('/saved-events/:eventId', userCtrl.saveEvent);
userRouter.delete('/saved-events/:eventId', userCtrl.unsaveEvent);
userRouter.get('/bookings', userCtrl.getMyBookings);
userRouter.get('/notifications', userCtrl.getNotifications);
userRouter.put('/notifications/read-all', userCtrl.markAllNotificationsRead);
userRouter.post('/apply-organizer', [
  userBody('organizationName').trim().notEmpty().isLength({ max: 200 }),
  userBody('description').trim().notEmpty().isLength({ max: 2000 }),
], validate, userCtrl.applyAsOrganizer);

module.exports.userRouter = userRouter;

// ═══════════════════════════════════════════════════════════════════════
// EVENT ROUTES (PUBLIC)
// ═══════════════════════════════════════════════════════════════════════
const eventRouter = require('express').Router();
const eventCtrl = require('../controllers/event.controller');
const { optionalAuth } = require('../middleware/auth');
const { discoverEventsValidator, reviewValidator } = require('../validators/event.validator');

eventRouter.get('/', discoverEventsValidator, validate, eventCtrl.discoverEvents);
eventRouter.get('/featured', eventCtrl.getFeaturedEvents);
eventRouter.get('/trending', eventCtrl.getTrendingEvents);
eventRouter.get('/categories', eventCtrl.getCategories);
eventRouter.get('/cities', eventCtrl.getCities);
eventRouter.get('/search', eventCtrl.searchEvents);
eventRouter.get('/:slug', optionalAuth, eventCtrl.getEventBySlug);
eventRouter.get('/:slug/reviews', eventCtrl.getEventReviews);
eventRouter.post('/:slug/reviews', protect, reviewValidator, validate, eventCtrl.writeReview);

module.exports.eventRouter = eventRouter;

// ═══════════════════════════════════════════════════════════════════════
// BOOKING ROUTES
// ═══════════════════════════════════════════════════════════════════════
const bookingRouter = require('express').Router();
const bookingCtrl = require('../controllers/booking.controller');

bookingRouter.use(protect);
bookingRouter.post('/initiate', bookingCtrl.initiateBooking);
bookingRouter.post('/verify', bookingCtrl.verifyPayment);
bookingRouter.get('/:bookingId', bookingCtrl.getBooking);
bookingRouter.post('/:bookingId/cancel', bookingCtrl.cancelBooking);

module.exports.bookingRouter = bookingRouter;

// ═══════════════════════════════════════════════════════════════════════
// ORGANIZER ROUTES
// ═══════════════════════════════════════════════════════════════════════
const organizerRouter = require('express').Router();
const orgCtrl = require('../controllers/organizer.controller');
const { restrictTo } = require('../middleware/auth');
const { uploadEventImages, uploadLogo } = require('../config/cloudinary');
const { createEventValidator, updateEventValidator } = require('../validators/event.validator');

const orgMiddleware = [protect, restrictTo('organizer', 'admin')];

organizerRouter.get('/dashboard', ...orgMiddleware, orgCtrl.getDashboard);
organizerRouter.get('/events', ...orgMiddleware, orgCtrl.getMyEvents);
organizerRouter.post('/events', ...orgMiddleware,
  uploadEventImages.fields([{ name: 'coverImage', maxCount: 1 }, { name: 'images', maxCount: 8 }]),
  createEventValidator, validate, orgCtrl.createEvent
);
organizerRouter.get('/events/:id', ...orgMiddleware, orgCtrl.getMyEvents);
organizerRouter.put('/events/:id', ...orgMiddleware,
  uploadEventImages.fields([{ name: 'coverImage', maxCount: 1 }, { name: 'images', maxCount: 8 }]),
  updateEventValidator, validate, orgCtrl.updateEvent
);
organizerRouter.post('/events/:id/submit', ...orgMiddleware, orgCtrl.submitEvent);
organizerRouter.post('/events/:id/cancel', ...orgMiddleware, orgCtrl.cancelEvent);
organizerRouter.get('/events/:id/attendees', ...orgMiddleware, orgCtrl.getAttendees);
organizerRouter.post('/events/:id/check-in', ...orgMiddleware, orgCtrl.checkIn);
organizerRouter.get('/events/:id/analytics', ...orgMiddleware, orgCtrl.getEventAnalytics);
organizerRouter.post('/payouts/request', ...orgMiddleware, orgCtrl.requestPayout);
organizerRouter.put('/profile', ...orgMiddleware, uploadLogo.single('logo'), orgCtrl.updateProfile);

module.exports.organizerRouter = organizerRouter;

// ═══════════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ═══════════════════════════════════════════════════════════════════════
const adminRouter = require('express').Router();
const adminCtrl = require('../controllers/admin.controller');

const adminMiddleware = [protect, restrictTo('admin')];

adminRouter.get('/dashboard', ...adminMiddleware, adminCtrl.getDashboard);
adminRouter.get('/users', ...adminMiddleware, adminCtrl.getUsers);
adminRouter.put('/users/:id/ban', ...adminMiddleware, adminCtrl.banUser);
adminRouter.put('/users/:id/unban', ...adminMiddleware, adminCtrl.unbanUser);
adminRouter.get('/organizer-applications', ...adminMiddleware, adminCtrl.getOrganizerApplications);
adminRouter.put('/organizer-applications/:id/approve', ...adminMiddleware, adminCtrl.approveOrganizer);
adminRouter.put('/organizer-applications/:id/reject', ...adminMiddleware, adminCtrl.rejectOrganizer);
adminRouter.get('/events', ...adminMiddleware, adminCtrl.getEvents);
adminRouter.put('/events/:id/approve', ...adminMiddleware, adminCtrl.approveEvent);
adminRouter.put('/events/:id/reject', ...adminMiddleware, adminCtrl.rejectEvent);
adminRouter.put('/events/:id/feature', ...adminMiddleware, adminCtrl.featureEvent);
adminRouter.get('/payouts', ...adminMiddleware, adminCtrl.getPayouts);
adminRouter.put('/payouts/:id/process', ...adminMiddleware, adminCtrl.processPayout);
adminRouter.get('/reviews', ...adminMiddleware, adminCtrl.getReviews);
adminRouter.delete('/reviews/:id', ...adminMiddleware, adminCtrl.deleteReview);

module.exports.adminRouter = adminRouter;
