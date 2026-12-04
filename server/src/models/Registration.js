const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expo',
      required: true,
      index: true,
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session',
      default: null,
    },
    type: {
      type: String,
      enum: ['expo', 'session'],
      required: true,
    },
    status: {
      type: String,
      enum: ['registered', 'cancelled', 'attended'],
      default: 'registered',
    },
    ticketCode: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

registrationSchema.index(
  { user: 1, expo: 1, session: 1, type: 1 },
  { unique: true }
);

module.exports = mongoose.model('Registration', registrationSchema);
