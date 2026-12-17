const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Streaming', 'Software', 'Gaming', 'Cloud', 'Utilities', 'Other']
  },
  amount: {
    type: Number,
    required: true,
    min: [0, 'Amount cannot be negative']
  },
  billingCycle: {
    type: String,
    required: true,
    enum: ['monthly', 'annual']
  },
  nextRenewalDate: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save/update
subscriptionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Indexes for efficient queries
subscriptionSchema.index({ user: 1, nextRenewalDate: 1 });
subscriptionSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);