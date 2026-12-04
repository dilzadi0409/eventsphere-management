const mongoose = require('mongoose');

const expoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expo title is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 3000,
    },
    theme: {
      type: String,
      trim: true,
      default: 'Innovation & Technology',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    floorPlanRows: {
      type: Number,
      default: 4,
      min: 1,
      max: 20,
    },
    floorPlanCols: {
      type: Number,
      default: 6,
      min: 1,
      max: 20,
    },
    capacity: {
      type: Number,
      default: 1000,
      min: 1,
    },
    bannerUrl: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

expoSchema.index({ title: 'text', description: 'text', theme: 'text', location: 'text' });

module.exports = mongoose.model('Expo', expoSchema);
