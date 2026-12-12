const mongoose = require('mongoose');
const { COMMENT_VISIBILITY } = require('../config/constants');

const caseCommentSchema = new mongoose.Schema(
  {
    case: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Case',
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorRole: {
      type: String,
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    content: {
      type: String,
      required: [true, 'Comment content is required'],
      trim: true,
      maxlength: 3000,
    },
    visibility: {
      type: String,
      enum: Object.values(COMMENT_VISIBILITY),
      default: COMMENT_VISIBILITY.PUBLIC_STUDENT,
      index: true,
    },
    isFollowUpQuestion: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CaseComment', caseCommentSchema);
