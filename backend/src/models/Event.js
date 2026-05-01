const mongoose = require('mongoose');
const slugify = require('slugify');

const ticketTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Ticket type name is required'],
    trim: true,
    maxlength: [100, 'Ticket type name cannot exceed 100 characters'],
  },
  description: { type: String, maxlength: [500, 'Description cannot exceed 500 characters'] },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  currency: { type: String, default: 'INR' },
  totalQuantity: {
    type: Number,
    required: [true, 'Total quantity is required'],
    min: [1, 'Total quantity must be at least 1'],
  },
  soldQuantity: { type: Number, default: 0 },
  availableQuantity: { type: Number },
  salesStartDate: { type: Date },
  salesEndDate: { type: Date },
  maxPerPerson: { type: Number, default: 4, min: 1, max: 10 },
  isActive: { type: Boolean, default: true },
  perks: [{ type: String, maxlength: 200 }],
}, { _id: true });

ticketTypeSchema.pre('save', function (next) {
  this.availableQuantity = this.totalQuantity - this.soldQuantity;
  next();
});

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    minlength: [5, 'Title must be at least 5 characters'],
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['music', 'comedy', 'workshop', 'food', 'sports', 'art', 'cultural', 'networking', 'kids', 'fitness', 'tech', 'other'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [50000, 'Description too long'],
  },
  tags: [{ type: String, trim: true, lowercase: true, maxlength: 50 }],

  images: [{
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  }],
  coverImage: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },

  venue: {
    name: { type: String, required: [true, 'Venue name is required'], trim: true },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    city: { type: String, required: [true, 'City is required'], trim: true },
    state: { type: String, required: [true, 'State is required'], trim: true },
    pincode: { type: String, trim: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
    },
  },

  isOnline: { type: Boolean, default: false },
  onlineLink: {
    type: String,
    validate: {
      validator: function (v) { return !this.isOnline || (v && v.length > 0); },
      message: 'Online link is required for online events',
    },
  },

  startDate: { type: Date, required: [true, 'Start date is required'] },
  endDate: { type: Date, required: [true, 'End date is required'] },
  startTime: { type: String, required: [true, 'Start time is required'] },
  endTime: { type: String, required: [true, 'End time is required'] },
  timezone: { type: String, default: 'Asia/Kolkata' },

  status: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'rejected', 'cancelled', 'completed'],
    default: 'draft',
  },
  rejectionReason: { type: String },

  isFeatured: { type: Boolean, default: false },
  featuredUntil: { type: Date },

  ticketTypes: [ticketTypeSchema],
  totalCapacity: { type: Number, default: 0 },
  totalTicketsSold: { type: Number, default: 0 },

  ageRestriction: { type: String },
  isRefundable: { type: Boolean, default: true },
  refundPolicy: { type: String },

  views: { type: Number, default: 0 },
  wishlistCount: { type: Number, default: 0 },
  popularityScore: { type: Number, default: 0 },

  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  reminderSent24h: { type: Boolean, default: false },
  reminderSent2h: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// ─── Indexes ──────────────────────────────────────────────────────────────────
eventSchema.index({ 'venue.coordinates': '2dsphere' });
eventSchema.index({ title: 'text', tags: 'text', description: 'text', 'venue.name': 'text' });
eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ 'venue.city': 1, category: 1, status: 1 });
eventSchema.index({ organizer: 1, status: 1 });
eventSchema.index({ isFeatured: 1, status: 1 });
eventSchema.index({ popularityScore: -1 });
eventSchema.index({ createdAt: -1 });

// ─── Auto-generate slug ───────────────────────────────────────────────────────
eventSchema.pre('save', async function (next) {
  if (!this.isModified('title') && this.slug) return next();

  let baseSlug = slugify(this.title, { lower: true, strict: true, remove: /[*+~.()'"!:@]/g });
  let slug = baseSlug;
  let counter = 2;

  while (true) {
    const existing = await mongoose.model('Event').findOne({ slug, _id: { $ne: this._id } });
    if (!existing) break;
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  this.slug = slug;
  next();
});

// ─── Recalculate capacity ─────────────────────────────────────────────────────
eventSchema.pre('save', function (next) {
  if (this.ticketTypes && this.ticketTypes.length > 0) {
    this.totalCapacity = this.ticketTypes.reduce((sum, t) => sum + t.totalQuantity, 0);
    this.totalTicketsSold = this.ticketTypes.reduce((sum, t) => sum + t.soldQuantity, 0);
    // Recalculate available per ticket type
    this.ticketTypes.forEach(t => {
      t.availableQuantity = t.totalQuantity - t.soldQuantity;
    });
  }
  next();
});

// ─── Popularity score ─────────────────────────────────────────────────────────
eventSchema.methods.recalculatePopularityScore = function () {
  this.popularityScore = (this.views * 0.3) + (this.totalTicketsSold * 0.5) + (this.wishlistCount * 0.2);
};

// Virtual: is event sold out
eventSchema.virtual('isSoldOut').get(function () {
  if (!this.ticketTypes || this.ticketTypes.length === 0) return false;
  return this.ticketTypes.every(t => t.availableQuantity === 0 || !t.isActive);
});

// Virtual: minimum ticket price
eventSchema.virtual('minPrice').get(function () {
  if (!this.ticketTypes || this.ticketTypes.length === 0) return 0;
  const activePrices = this.ticketTypes.filter(t => t.isActive).map(t => t.price);
  return activePrices.length > 0 ? Math.min(...activePrices) : 0;
});

const Event = mongoose.model('Event', eventSchema);
module.exports = Event;