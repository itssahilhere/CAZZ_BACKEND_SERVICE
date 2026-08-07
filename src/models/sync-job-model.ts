import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import {
  SyncJob,
  SyncJobCheckpoint,
  SyncJobError,
  SyncJobStats,
} from '../interfaces/sync-job-interface';
import {
  PROVIDER_VALUES,
  SyncJobStatus,
  SYNC_JOB_STATUS_VALUES,
  SYNC_KIND_VALUES,
} from '../types/enums';

const DEFAULT_TTL_DAYS = 30;

const checkpointSubdocSchema = new Schema<SyncJobCheckpoint>(
  {
    pageToken: { type: String },
    historyId: { type: String },
    deltaLink: { type: String },
  },
  { _id: false }
);

const statsSubdocSchema = new Schema<SyncJobStats>(
  {
    listed: { type: Number, default: 0 },
    fetched: { type: Number, default: 0 },
    upserted: { type: Number, default: 0 },
    deleted: { type: Number, default: 0 },
  },
  { _id: false }
);

const errorSubdocSchema = new Schema<SyncJobError>(
  {
    code: { type: String, required: true },
    message: { type: String, required: true, maxlength: 1000 },
    retryable: { type: Boolean, required: true },
  },
  { _id: false }
);

/**
 * SyncJob schema — audit trail and progress for sync runs.
 */
const syncJobSchema = new Schema<SyncJob>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    connectedAccountId: {
      type: Schema.Types.ObjectId,
      ref: 'ConnectedAccount',
      required: true,
    },
    provider: {
      type: String,
      enum: PROVIDER_VALUES,
      required: true,
    },
    kind: {
      type: String,
      enum: SYNC_KIND_VALUES,
      required: true,
    },
    status: {
      type: String,
      enum: SYNC_JOB_STATUS_VALUES,
      default: SyncJobStatus.QUEUED,
      required: true,
    },
    checkpoint: {
      type: checkpointSubdocSchema,
      default: () => ({}),
    },
    stats: {
      type: statsSubdocSchema,
      default: () => ({ listed: 0, fetched: 0, upserted: 0, deleted: 0 }),
    },
    error: {
      type: errorSubdocSchema,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => {
        const date = new Date();
        date.setDate(date.getDate() + DEFAULT_TTL_DAYS);
        return date;
      },
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.SYNC_JOB,
  }
);

// Job history per connected account (newest first)
syncJobSchema.index(
  { connectedAccountId: 1, createdAt: -1 },
  { name: 'idx_sync_job_account_created_desc' }
);

// TTL cleanup for bounded job retention
syncJobSchema.index(
  { expiresAt: 1 },
  { name: 'idx_sync_job_expires_at_ttl', expireAfterSeconds: 0 }
);

export const SyncJobModel: Model<SyncJob> =
  mongoose.models.SyncJob || mongoose.model<SyncJob>('SyncJob', syncJobSchema);
