const mongoose = require('mongoose');

const relatedCaseSchema = new mongoose.Schema(
  {
    sourceCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: true,
      index: true,
    },
    targetCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    relationshipType: {
      type: String,
      enum: [
        'linked_issue',
        'cross_department_dependency',
        'follow_on',
        'root_cause',
      ],
      default: 'linked_issue',
    },
    note: {
      type: String,
      trim: true,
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

relatedCaseSchema.index({ sourceCase: 1, targetCase: 1 }, { unique: true });

module.exports = mongoose.model('RelatedCase', relatedCaseSchema);
