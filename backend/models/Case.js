const mongoose = require('mongoose');
const { CASE_STATUSES, PRIORITIES, CATEGORIES } = require('../config/constants');

const caseSchema = new mongoose.Schema(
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
    studentProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Case title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Case description is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      enum: CATEGORIES,
      index: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: CASE_STATUSES,
      default: 'Submitted',
      index: true,
    },
    primaryDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    secondaryDepartments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
      },
    ],
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isConfidential: {
      type: Boolean,
      default: false,
      index: true,
    },
    requiresHumanPriorityReview: {
      type: Boolean,
      default: false,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    resolutionDetails: {
      type: String,
      trim: true,
      default: '',
    },
    resolutionApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolutionApprovedAt: {
      type: Date,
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
    escalatedAt: {
      type: Date,
      default: null,
    },
    escalationReason: {
      type: String,
      trim: true,
      default: '',
    },
    aiMetadata: {
      suggestedCategory: { type: String, default: '' },
      suggestedDepartment: { type: String, default: '' },
      suggestedPriority: { type: String, default: '' },
      keywords: [{ type: String }],
      summary: { type: String, default: '' },
      provider: { type: String, default: '' },
      lastAnalyzedAt: { type: Date, default: null },
    },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

caseSchema.index({ title: 'text', description: 'text', caseId: 'text' });
caseSchema.index({ primaryDepartment: 1, status: 1, priority: 1 });
caseSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model('Case', caseSchema);
