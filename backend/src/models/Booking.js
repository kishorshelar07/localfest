const mongoose = require('mongoose');
const crypto = require('crypto');

const ticketItemSchema = new mongoose.Schema({
  ticketTypeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  ticketTypeName: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  qrCode: { type: String, unique: true, sparse: true },
  isScanned: { type: Boolean, default: false },
  scannedAt: { type: Date },
});

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    unique: true,
    uppercase: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  tickets: [ticketItemSchema],

  totalAmount: { type: Number, required: true, min: 0 },
  platformFee: { type: Number, required: true, min: 0 },
  organizerAmount: { type: Number, required: true, min: 0 },

  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paymentMethod: { type: String, default: 'razorpay' },

  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String, select: false },

  bookingStatus: {
    type: String,
    enum: ['confirmed', 'cancelled', 'attended'],
    default: 'confirmed',
  },
  cancellationReason: { type: String },
  cancelledAt: { type: Date },
  refundInitiatedAt: { type: Date },

  // Hold expires for pending payment
  holdExpiresAt: { type: Date },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// ─── Indexes ──────────────────────────────────────────────────────────────────
bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ event: 1, paymentStatus: 1 });
bookingSchema.index({ razorpayOrderId: 1 });

// ─── Auto-generate booking ID ─────────────────────────────────────────────────
bookingSchema.pre('save', function (next) {
  if (!this.bookingId) {
    const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
    this.bookingId = `LF-${randomPart}`;
  }
  next();
});

const Booking = mongoose.model('Booking', bookingSchema);
module.exports = Booking;