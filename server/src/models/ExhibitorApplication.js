const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    url: { type: String, required: true },
    mimetype: { type: String, default: '' },
  },
  { _id: false }
);

const exhibitorApplicationSchema = new mongoose.Schema(
  {
    expo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expo',
      required: true,
      index: true,
    },
    exhibitor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Company description is required'],
      trim: true,
      maxlength: 2000,
    },
    productsServices: {
      type: [String],
      default: [],
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    logoUrl: {
      type: String,
      default: '',
    },
    documents: {
      type: [documentSchema],
      default: [],
    },
    preferredBoothSize: {
      type: String,
      enum: ['small', 'medium', 'large', 'custom'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
    },
    assignedBooth: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booth',
      default: null,
    },
  },
  { timestamps: true }
);

exhibitorApplicationSchema.index({ expo: 1, exhibitor: 1 }, { unique: true });

module.exports = mongoose.model('ExhibitorApplication', exhibitorApplicationSchema);
