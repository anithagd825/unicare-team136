import mongoose from 'mongoose';
import {
  ASSIGNABLE_TEAMS,
  CASE_CATEGORIES,
  CASE_PRIORITIES,
  CASE_STATUSES,
} from '../config/constants.js';

const supportCaseSchema = new mongoose.Schema(
  {
    caseId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Case title is required'],
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      required: [true, 'Case description is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: CASE_CATEGORIES,
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: CASE_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: CASE_STATUSES,
      default: 'Open',
      index: true,
    },
    assignedTeam: {
      type: String,
      enum: ASSIGNABLE_TEAMS,
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    involvedTeams: {
      type: [String],
      enum: ASSIGNABLE_TEAMS,
      default: [],
    },
    isConfidential: {
      type: Boolean,
      default: false,
      index: true,
    },
    followUpDate: {
      type: Date,
      default: null,
      index: true,
    },
    followUpNote: {
      type: String,
      trim: true,
      default: '',
    },
    slaDueDate: {
      type: Date,
      default: null,
    },
    resolutionSummary: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    studentRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    studentFeedback: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

supportCaseSchema.index({ status: 1, priority: 1, createdAt: -1 });
supportCaseSchema.index({ assignedTeam: 1, status: 1 });
supportCaseSchema.index({ department: 1, isConfidential: 1 });

const SupportCase = mongoose.model('SupportCase', supportCaseSchema);
export default SupportCase;
