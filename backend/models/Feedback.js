const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    case: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: true,
      unique: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    resolutionSpeedRating: {
      type: Number,
      min: 1,
      max: 5,
      default: 4,
    },
    staffHelpfulnessRating: {
      type: Number,
      min: 1,
      max: 5,
      default: 4,
    },
    comments: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    wouldRecommend: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
