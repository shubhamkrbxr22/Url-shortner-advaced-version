const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  urlId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Url',
    required: true,
    index: true,
  },
  shortCode: {
    type: String,
    required: true,
    index: true,
  },
  // Geo
  ip: String,
  country: { type: String, default: 'Unknown' },
  countryCode: { type: String, default: '' },
  city: { type: String, default: 'Unknown' },
  region: { type: String, default: '' },
  // Device
  browser: { type: String, default: 'Unknown' },
  browserVersion: String,
  os: { type: String, default: 'Unknown' },
  device: {
    type: String,
    enum: ['desktop', 'mobile', 'tablet', 'bot', 'unknown'],
    default: 'unknown',
  },
  // Referrer
  referrer: { type: String, default: 'Direct' },
  // Unique visitor tracking
  fingerprint: String, // hash of ip+ua
  isUnique: { type: Boolean, default: false },
}, {
  timestamps: true,
  // compound index for time-series queries
});

clickSchema.index({ urlId: 1, createdAt: -1 });
clickSchema.index({ shortCode: 1, createdAt: -1 });
clickSchema.index({ urlId: 1, country: 1 });
clickSchema.index({ urlId: 1, device: 1 });

module.exports = mongoose.model('Click', clickSchema);
