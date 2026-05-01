const mongoose = require('mongoose');

// ─── Review Model ─────────────────────────────────────────────────────────────
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  isVerifiedAttendee: { type: Boolean, default: false },
  helpfulVotes: { type: Number, default: 0 },
  isHidden: { type: Boolean, default: false },
}, {
  timestamps: true,
});

reviewSchema.index({ event: 1, user: 1 }, { unique: true }); // One review per event per user
reviewSchema.index({ organizer: 1, rating: 1 });
reviewSchema.index({ event: 1, createdAt: -1 });
reviewSchema.index({ isHidden: 1 });

// Update organizer rating after review save/remove
reviewSchema.post('save', async function () {
  await updateOrganizerRating(this.organizer);
});
reviewSchema.post('deleteOne', { document: true }, async function () {
  await updateOrganizerRating(this.organizer);
});

const updateOrganizerRating = async (organizerId) => {
  try {
    const OrganizerProfile = mongoose.model('OrganizerProfile');
    const Review = mongoose.model('Review');
    const stats = await Review.aggregate([
      { $match: { organizer: organizerId, isHidden: false } },
      { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (stats.length > 0) {
      await OrganizerProfile.findOneAndUpdate(
        { userId: organizerId },
        { rating: Math.round(stats[0].avgRating * 10) / 10, reviewCount: stats[0].count }
      );
    }
  } catch (err) {
    console.error('Failed to update organizer rating:', err);
  }
};

const Review = mongoose.model('Review', reviewSchema);

// ─── Payout Model ─────────────────────────────────────────────────────────────
const payoutSchema = new mongoose.Schema({
  organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  events: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }],
  totalAmount: { type: Number, required: true },
  platformFee: { type: Number, required: true },
  payableAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  },
  paymentDetails: {
    upiId: { type: String },
    accountNumber: { type: String },
    ifsc: { type: String },
    accountName: { type: String },
  },
  requestedAt: { type: Date, default: Date.now },
  processedAt: { type: Date },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  transactionId: { type: String },
}, { timestamps: true });

payoutSchema.index({ organizer: 1, status: 1 });
payoutSchema.index({ status: 1, requestedAt: -1 });

const Payout = mongoose.model('Payout', payoutSchema);

// ─── Notification Model ───────────────────────────────────────────────────────
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    required: true,
    enum: [
      'booking_confirmed',
      'booking_cancelled',
      'event_reminder_24h',
      'event_reminder_2h',
      'event_cancelled',
      'event_approved',
      'event_rejected',
      'review_request',
      'payout_processed',
      'payout_failed',
      'organizer_approved',
      'organizer_rejected',
      'new_follower',
    ],
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 }); // Auto-delete after 30 days

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = { Review, Payout, Notification };
