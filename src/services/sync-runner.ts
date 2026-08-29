import { SYNC_CONFIG } from '../config/sync-config';
import { ConnectedAccount } from '../interfaces/connected-account-interface';
import {
  EmailProvider,
  NormalizedEmailMessage,
} from '../interfaces/email-provider-interface';
import { SyncJob } from '../interfaces/sync-job-interface';
import { ConnectedAccountModel } from '../models/connected-account-model';
import { EmailMessageModel } from '../models/email-message-model';
import { SyncJobModel } from '../models/sync-job-model';
import {
  Provider,
  SyncJobStatus,
  SyncState,
} from '../types/enums';
import { isCustomError } from '../utils/errors-utils';
import { GoogleEmailProvider } from './google-email-provider';
import { MailboxTokenService } from './mailbox-token-service';
import { MicrosoftEmailProvider } from './microsoft-email-provider';
import { ThreadProjectionService } from './thread-projection-service';

const emailProviders: Record<Provider, EmailProvider> = {
  [Provider.GOOGLE]: new GoogleEmailProvider(),
  [Provider.MICROSOFT]: new MicrosoftEmailProvider(),
};

/**
 * Executes a SyncJob in-process. Swap the call site for BullMQ later.
 */
export class SyncRunner {
  static getProvider(provider: Provider): EmailProvider {
    return emailProviders[provider];
  }

  /**
   * Run a sync job end-to-end. Safe to fire-and-forget from EmailSyncService.
   */
  static async run(syncJobId: string): Promise<void> {
    const job = await SyncJobModel.findById(syncJobId);
    if (!job) {
      return;
    }

    const account = await ConnectedAccountModel.findById(job.connectedAccountId);
    if (!account) {
      await this.failJob(job, 'MAILBOX_NOT_FOUND', 'Connected mailbox not found', false);
      return;
    }

    try {
      await SyncJobModel.findByIdAndUpdate(job._id, {
        $set: { status: SyncJobStatus.RUNNING },
      });
      await ConnectedAccountModel.findByIdAndUpdate(account._id, {
        $set: {
          'syncState.lastSyncStatus': SyncState.RUNNING,
        },
        $unset: { 'syncState.lastError': 1 },
      });

      const accessToken = await MailboxTokenService.getAccessToken(account);
      const provider = this.getProvider(account.provider);
      const limit = SYNC_CONFIG.initialMessageLimit;
      let remaining = limit;
      let pageToken: string | undefined;
      let listed = 0;
      let fetched = 0;
      let upserted = 0;
      const touchedConversations = new Set<string>();

      while (remaining > 0) {
        const page = await provider.listInboxMessages(accessToken, {
          maxResults: Math.min(remaining, SYNC_CONFIG.listPageSize),
          pageToken,
        });

        listed += page.messages.length;
        fetched += page.messages.length;

        if (page.messages.length > 0) {
          const writeResult = await this.upsertMessages(
            account,
            page.messages
          );
          upserted += writeResult;
          for (const message of page.messages) {
            if (message.conversationId) {
              touchedConversations.add(message.conversationId);
            }
          }
        }

        await SyncJobModel.findByIdAndUpdate(job._id, {
          $set: {
            'stats.listed': listed,
            'stats.fetched': fetched,
            'stats.upserted': upserted,
            checkpoint: { pageToken },
          },
        });

        remaining -= page.messages.length;
        pageToken = page.nextPageToken;
        if (!pageToken || page.messages.length === 0) {
          break;
        }
      }

      await ThreadProjectionService.recompute(
        account.userId,
        account._id,
        account.provider,
        [...touchedConversations]
      );

      const cursor = await provider.getIncrementalCursor(accessToken);
      const now = new Date();

      await SyncJobModel.findByIdAndUpdate(job._id, {
        $set: {
          status: SyncJobStatus.COMPLETED,
          'stats.listed': listed,
          'stats.fetched': fetched,
          'stats.upserted': upserted,
          checkpoint: {
            pageToken: undefined,
            historyId: cursor.gmailHistoryId,
            deltaLink: cursor.graphDeltaLink,
          },
        },
      });

      await ConnectedAccountModel.findByIdAndUpdate(account._id, {
        $set: {
          'syncState.lastSyncAt': now,
          'syncState.lastSyncStatus': SyncState.IDLE,
          'syncState.initialSyncCompletedAt':
            account.syncState.initialSyncCompletedAt ?? now,
          ...(cursor.gmailHistoryId
            ? { 'syncState.gmailHistoryId': cursor.gmailHistoryId }
            : {}),
          ...(cursor.graphDeltaLink
            ? { 'syncState.graphDeltaLink': cursor.graphDeltaLink }
            : {}),
        },
        $unset: { 'syncState.lastError': 1 },
      });
    } catch (error) {
      const retryable = isRetryableError(error);
      const message =
        error instanceof Error ? error.message : 'Sync failed unexpectedly';
      const code =
        isCustomError(error) && 'code' in error
          ? String((error as { code: string }).code)
          : 'SYNC_FAILED';

      console.error('SyncRunner run error', {
        syncJobId,
        mailboxId: String(account._id),
        error: message,
        stack: error instanceof Error ? error.stack : undefined,
      });

      await this.failJob(job, code, message, retryable);
      await ConnectedAccountModel.findByIdAndUpdate(account._id, {
        $set: {
          'syncState.lastSyncStatus': SyncState.FAILED,
          'syncState.lastError': message.slice(0, 500),
          'syncState.lastSyncAt': new Date(),
        },
      });
    }
  }

  private static async upsertMessages(
    account: ConnectedAccount,
    messages: NormalizedEmailMessage[]
  ): Promise<number> {
    const ops = messages.map((message) => ({
      updateOne: {
        filter: {
          connectedAccountId: account._id,
          providerMessageId: message.providerMessageId,
        },
        update: {
          $set: {
            userId: account.userId,
            connectedAccountId: account._id,
            providerMessageId: message.providerMessageId,
            conversationId: message.conversationId,
            subject: message.subject,
            sender: message.sender,
            to: message.to,
            cc: message.cc,
            bcc: message.bcc,
            snippet: message.snippet,
            bodyPreview: message.bodyPreview,
            receivedAt: message.receivedAt,
            labelIds: message.labelIds,
            folderId: message.folderId,
            isRead: message.isRead,
            starred: message.starred,
            importance: message.importance,
            hasAttachments: message.hasAttachments,
            headers: message.headers,
            isDeleted: false,
            deletedAt: undefined,
          },
        },
        upsert: true,
      },
    }));

    const result = await EmailMessageModel.bulkWrite(ops, { ordered: false });
    return result.upsertedCount + result.modifiedCount + result.matchedCount;
  }

  private static async failJob(
    job: SyncJob,
    code: string,
    message: string,
    retryable: boolean
  ): Promise<void> {
    await SyncJobModel.findByIdAndUpdate(job._id, {
      $set: {
        status: SyncJobStatus.FAILED,
        error: {
          code,
          message: message.slice(0, 1000),
          retryable,
        },
      },
    });
  }
}

function isRetryableError(error: unknown): boolean {
  if (
    error &&
    typeof error === 'object' &&
    'retryable' in error &&
    typeof (error as { retryable: unknown }).retryable === 'boolean'
  ) {
    return (error as { retryable: boolean }).retryable;
  }

  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
  ) {
    const status = (error as { status: number }).status;
    return status === 429 || status >= 500;
  }

  return false;
}

/** Exported for tests */
export function classifySyncErrorRetryable(error: unknown): boolean {
  return isRetryableError(error);
}
