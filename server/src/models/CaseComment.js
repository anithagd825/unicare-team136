import mongoose from 'mongoose';
import { ASSIGNABLE_TEAMS } from '../config/constants.js';

const caseCommentSchema = new mongoose.Schema(
  {
    caseRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupportCase',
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
    visibility: {
      type: String,
      enum: ['public', 'internal'],
      required: true,
      default: 'public',
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: 3000,
    },
    mentionedTeams: {
      type: [String],
      enum: ASSIGNABLE_TEAMS,
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

caseCommentSchema.index({ caseRef: 1, visibility: 1, createdAt: 1 });

const CaseComment = mongoose.model('CaseComment', caseCommentSchema);
export default CaseComment;
