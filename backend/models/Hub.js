const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      match: [/^\d{6}$/, 'Pincode must be exactly 6 digits'],
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Same hub name in the same city cannot be inserted twice.
hubSchema.index({ name: 1, city: 1 }, { unique: true });

module.exports = mongoose.model('Hub', hubSchema);
