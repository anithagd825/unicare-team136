import mongoose from 'mongoose';

export const ACTIVITY_TYPES = [
  'CASE_CREATED',
  'ASSIGNED',
  'TEAM_ADDED',
  'STATUS_CHANGED',
  'PRIORITY_CHANGED',
  'ESCALATED',
  'FOLLOWUP_SCHEDULED',
  'RESOLVED',
  'CLOSED',
  'REOPENED',
];

const caseActivitySchema = new mongoose.Schema(
  {
    caseRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupportCase',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actionType: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

caseActivitySchema.index({ caseRef: 1, createdAt: 1 });

const CaseActivity = mongoose.model('CaseActivity', caseActivitySchema);
export default CaseActivity;
