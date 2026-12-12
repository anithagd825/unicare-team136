import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'CASE_CREATED',
  'CASE_ASSIGNED',
  'NEW_REPLY',
  'INTERNAL_NOTE',
  'STATUS_UPDATE',
  'ESCALATION',
  'FOLLOWUP_DUE',
  'CASE_RESOLVED',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    caseRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupportCase',
      required: true,
    },
    caseId: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
