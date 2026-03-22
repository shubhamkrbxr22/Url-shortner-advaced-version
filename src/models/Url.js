const mongoose = require('mongoose');

const urlSchema = new mongoose.Schema({
  shortCode: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
  },
  longUrl: {
    type: String,
    required: [true, 'Long URL is required'],
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // null = anonymous
    index: true,
  },
  // Custom alias (user-provided shortCode)
  isCustomAlias: {
    type: Boolean,
    default: false,
  },
  // Expiry
  expiresAt: {
    type: Date,
    default: null, // null = never expires
    index: { expireAfterSeconds: 0, sparse: true }, // TTL index
  },
  // Password protection
  password: {
    type: String, // bcrypt hash
    default: null,
    select: false,
  },
  hasPassword: {
    type: Boolean,
    default: false,
  },
  // OG Metadata (for link preview)
  ogMeta: {
    title: String,
    description: String,
    image: String,
    favicon: String,
  },
  // Stats counters (fast access)
  totalClicks: {
    type: Number,
    default: 0,
    index: true,
  },
  uniqueClicks: {
    type: Number,
    default: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true,
  },
}, { timestamps: true });

// Compound index for user + creation time (dashboard query)
urlSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Url', urlSchema);
