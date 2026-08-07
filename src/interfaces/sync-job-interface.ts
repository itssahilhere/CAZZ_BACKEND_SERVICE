import { Types } from 'mongoose';
import { Provider, SyncJobStatus, SyncKind } from '../types/enums';

/**
 * Typed checkpoint for sync job state.
 * pageToken (pagination) is distinct from historyId / deltaLink (incremental cursors).
 */
export interface SyncJobCheckpoint {
  pageToken?: string;
  historyId?: string;
  deltaLink?: string;
}

/**
 * Sync job progress statistics.
 */
export interface SyncJobStats {
  listed: number;
  fetched: number;
  upserted: number;
  deleted: number;
}

/**
 * Sync job error details.
 */
export interface SyncJobError {
  code: string;
  message: string;
  retryable: boolean;
}

/**
 * SyncJob tracks a single sync operation for a connected account.
 */
export interface SyncJob {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  provider: Provider;
  kind: SyncKind;
  status: SyncJobStatus;
  checkpoint: SyncJobCheckpoint;
  stats: SyncJobStats;
  error?: SyncJobError;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating a sync job.
 */
export interface SyncJobCreate {
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  provider: Provider;
  kind: SyncKind;
  checkpoint?: Partial<SyncJobCheckpoint>;
  expiresAt?: Date;
}

/**
 * Fields that can be updated during sync job execution.
 */
export interface SyncJobUpdate {
  status?: SyncJobStatus;
  checkpoint?: Partial<SyncJobCheckpoint>;
  stats?: Partial<SyncJobStats>;
  error?: SyncJobError;
}
