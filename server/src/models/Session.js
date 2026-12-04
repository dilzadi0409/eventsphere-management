const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expo',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Session title is required'],
      trim: true,
      maxlength: 200,
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    speaker: {
      name: { type: String, required: [true, 'Speaker name is required'], trim: true },
      title: { type: String, trim: true, default: '' },
      bio: { type: String, trim: true, default: '' },
    },
    location: {
      type: String,
      required: [true, 'Session location is required'],
      trim: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
    },
    category: {
      type: String,
      enum: ['keynote', 'workshop', 'panel', 'networking', 'demo'],
      default: 'keynote',
    },
    capacity: {
      type: Number,
      default: 100,
      min: 1,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ expo: 1, startTime: 1 });

module.exports = mongoose.model('Session', sessionSchema);
