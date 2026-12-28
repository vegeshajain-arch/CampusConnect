import mongoose from 'mongoose';

export const SYNC_STATUSES = ['running', 'success', 'partial', 'failed', 'skipped'];
export const SYNC_TRIGGERS = ['manual', 'scheduled'];

const syncLogSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      required: [true, 'Provider identifier is required'],
      trim: true,
      lowercase: true,
      maxlength: [60, 'Provider identifier cannot exceed 60 characters'],
    },
    sourceName: {
      type: String,
      required: [true, 'Source name is required'],
      trim: true,
      maxlength: [80, 'Source name cannot exceed 80 characters'],
    },
    trigger: {
      type: String,
      enum: {
        values: SYNC_TRIGGERS,
        message: 'Trigger must be manual or scheduled',
      },
      default: 'manual',
    },
    status: {
      type: String,
      enum: {
        values: SYNC_STATUSES,
        message: 'Invalid sync status',
      },
      default: 'running',
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    durationMs: {
      type: Number,
      min: 0,
      default: null,
    },
    fetchedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    insertedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    updatedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    skippedDuplicates: {
      type: Number,
      min: 0,
      default: 0,
    },
    invalidCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    errorMessage: {
      type: String,
      trim: true,
      maxlength: [1000, 'Error message cannot exceed 1000 characters'],
      default: '',
    },
    rateLimit: {
      limit: { type: Number, default: null },
      remaining: { type: Number, default: null },
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

syncLogSchema.index({ provider: 1, startedAt: -1 });
syncLogSchema.index({ status: 1, startedAt: -1 });
syncLogSchema.index({ createdAt: -1 });

const SyncLog = mongoose.model('SyncLog', syncLogSchema);

export default SyncLog;
