const mongoose = require('mongoose');

const caseHistorySchema = new mongoose.Schema(
  {
    case: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    previousValue: {
      type: String,
      default: '',
    },
    newValue: {
      type: String,
      default: '',
    },
    details: {
      type: String,
      trim: true,
      default: '',
    },
    visibility: {
      type: String,
      enum: ['all_authorized', 'internal_only', 'counsellor_only'],
      default: 'all_authorized',
    },
  },
  { timestamps: true }
);

caseHistorySchema.index({ case: 1, createdAt: 1 });

module.exports = mongoose.model('CaseHistory', caseHistorySchema);
