const mongoose = require('mongoose');
const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const KEY = Buffer.from(process.env.ENCRYPTION_KEY || 'a'.repeat(32), 'hex');

const encrypt = (text) => {
  if (!text) return '';
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
};

const decrypt = (encryptedText) => {
  if (!encryptedText || !encryptedText.includes(':')) return '';
  const [ivHex, encHex] = encryptedText.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const encryptedBuffer = Buffer.from(encHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  const decrypted = Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
  return decrypted.toString('utf8');
};

const organizerProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  organizationName: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    maxlength: [200, 'Organization name cannot exceed 200 characters'],
  },
  description: {
    type: String,
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  logo: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },
  website: {
    type: String,
    match: [/^https?:\/\/.+/, 'Please enter a valid URL'],
  },
  socialLinks: {
    instagram: { type: String },
    facebook: { type: String },
    twitter: { type: String },
  },

  // Encrypted bank details
  _bankDetailsEncrypted: { type: String, select: false },

  applicationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  applicationRejectionReason: { type: String },
  applicationSubmittedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Stats
  totalEventsHosted: { type: Number, default: 0 },
  totalTicketsSold: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual for bank details (decrypt on access)
organizerProfileSchema.virtual('bankDetails').get(function () {
  if (!this._bankDetailsEncrypted) return null;
  try {
    return JSON.parse(decrypt(this._bankDetailsEncrypted));
  } catch {
    return null;
  }
});

// Method to set bank details (encrypts automatically)
organizerProfileSchema.methods.setBankDetails = function (details) {
  this._bankDetailsEncrypted = encrypt(JSON.stringify(details));
};

// Method to get bank details (safe for API response — mask account number)
organizerProfileSchema.methods.getSafeBankDetails = function () {
  const details = this.bankDetails;
  if (!details) return null;
  return {
    accountName: details.accountName,
    ifsc: details.ifsc,
    accountNumber: details.accountNumber ? `****${details.accountNumber.slice(-4)}` : '',
    upiId: details.upiId,
  };
};

organizerProfileSchema.index({ applicationStatus: 1 });
organizerProfileSchema.index({ rating: -1 });

const OrganizerProfile = mongoose.model('OrganizerProfile', organizerProfileSchema);
module.exports = OrganizerProfile;