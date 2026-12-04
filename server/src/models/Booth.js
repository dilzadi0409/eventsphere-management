const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, trim: true, default: 'Representative' },
    email: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const boothSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expo',
      required: true,
      index: true,
    },
    boothNumber: {
      type: String,
      required: [true, 'Booth number is required'],
      trim: true,
    },
    size: {
      type: String,
      enum: ['small', 'medium', 'large', 'custom'],
      default: 'medium',
    },
    dimensions: {
      type: String,
      trim: true,
      default: '10x10 ft',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      default: 500,
    },
    position: {
      row: { type: Number, required: true, min: 1 },
      col: { type: Number, required: true, min: 1 },
      zone: { type: String, trim: true, default: 'Main Hall' },
    },
    status: {
      type: String,
      enum: ['available', 'reserved', 'occupied', 'maintenance'],
      default: 'available',
    },
    exhibitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExhibitorApplication',
      default: null,
    },
    productsShowcased: {
      type: [String],
      default: [],
    },
    staffInfo: {
      type: [staffSchema],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    visitCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

boothSchema.index({ expo: 1, boothNumber: 1 }, { unique: true });

module.exports = mongoose.model('Booth', boothSchema);
