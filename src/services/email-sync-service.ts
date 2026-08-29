import { Types } from 'mongoose';
import { SYNC_CONFIG } from '../config/sync-config';
import { ConnectedAccountModel } from '../models/connected-account-model';
import { SyncJobModel } from '../models/sync-job-model';
import {
  ConnectedAccountStatus,
  SyncJobStatus,
  SyncKind,
  SyncState,
} from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';
import { SyncRunner } from './sync-runner';

export interface SyncStartResult {
  syncJobId: string;
  status: SyncJobStatus;
}

export interface SyncStatusResult {
  status: SyncJobStatus | SyncState;
  totalEmails: number;
  syncedEmails: number;
  lastSyncAt?: Date;
  syncJobId?: string;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

/**
 * Starts mailbox sync and reports status. Does not execute the sync loop.
 */
export class EmailSyncService {
  /**
   * Create a SyncJob and kick off in-process execution.
   * Returns immediately with 202 semantics at the controller layer.
   */
  static async start(
    userId: string,
    mailboxId: string
  ): Promise<SyncStartResult> {
    try {
      const account = await this.findOwnedMailbox(userId, mailboxId);

      const staleBefore = new Date(
        Date.now() - SYNC_CONFIG.staleJobThresholdMs
      );
      const activeJob = await SyncJobModel.findOne({
        connectedAccountId: account._id,
        status: {
          $in: [SyncJobStatus.QUEUED, SyncJobStatus.RUNNING],
        },
      }).sort({ createdAt: -1 });

      if (activeJob) {
        const isStale = activeJob.updatedAt < staleBefore;
        if (!isStale) {
          throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.SYNC_ALREADY_RUNNING);
        }

        await SyncJobModel.findByIdAndUpdate(activeJob._id, {
          $set: {
            status: SyncJobStatus.FAILED,
            error: {
              code: 'STALE_JOB',
              message: 'Sync job abandoned after exceeding the stale threshold',
              retryable: true,
            },
          },
        });
      }

      const job = await SyncJobModel.create({
        userId: account.userId,
        connectedAccountId: account._id,
        provider: account.provider,
        kind: account.syncState.initialSyncCompletedAt
          ? SyncKind.INITIAL
          : SyncKind.INITIAL,
        status: SyncJobStatus.QUEUED,
        checkpoint: {},
        stats: { listed: 0, fetched: 0, upserted: 0, deleted: 0 },
      });

      // BullMQ seam: replace with queue.add(String(job._id)) later.
      void SyncRunner.run(String(job._id)).catch((error) => {
        console.error('Unhandled sync runner failure', {
          syncJobId: String(job._id),
          error: error instanceof Error ? error.message : String(error),
        });
      });

      return {
        syncJobId: String(job._id),
        status: SyncJobStatus.QUEUED,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'EmailSyncService',
        method: 'start',
        userId,
        mailboxId,
      });
    }
  }

  /**
   * Latest sync progress for a mailbox owned by the user.
   */
  static async getStatus(
    userId: string,
    mailboxId: string
  ): Promise<SyncStatusResult> {
    try {
      const account = await this.findOwnedMailbox(userId, mailboxId);
      const latestJob = await SyncJobModel.findOne({
        connectedAccountId: account._id,
      }).sort({ createdAt: -1 });

      if (!latestJob) {
        return {
          status: account.syncState.lastSyncStatus,
          totalEmails: SYNC_CONFIG.initialMessageLimit,
          syncedEmails: 0,
          lastSyncAt: account.syncState.lastSyncAt,
        };
      }

      return {
        status: latestJob.status,
        totalEmails: SYNC_CONFIG.initialMessageLimit,
        syncedEmails: latestJob.stats.upserted,
        lastSyncAt:
          latestJob.status === SyncJobStatus.COMPLETED
            ? latestJob.updatedAt
            : account.syncState.lastSyncAt,
        syncJobId: String(latestJob._id),
        error: latestJob.error,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'EmailSyncService',
        method: 'getStatus',
        userId,
        mailboxId,
      });
    }
  }

  private static async findOwnedMailbox(userId: string, mailboxId: string) {
    if (!Types.ObjectId.isValid(mailboxId)) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }

    const account = await ConnectedAccountModel.findOne({
      _id: new Types.ObjectId(mailboxId),
      userId: new Types.ObjectId(userId),
      status: ConnectedAccountStatus.ACTIVE,
    });

    if (!account) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }

    return account;
  }
}
