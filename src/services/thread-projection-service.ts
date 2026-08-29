import { Types } from 'mongoose';
import { SYNC_CONFIG } from '../config/sync-config';
import { EmailThreadUpsert } from '../interfaces/email-thread-interface';
import { EmailParticipant } from '../interfaces/email-message-interface';
import { EmailMessageModel } from '../models/email-message-model';
import { EmailThreadModel } from '../models/email-thread-model';
import { Provider } from '../types/enums';
import { ErrorHandler } from '../utils/error-handler';

interface ThreadAggregationRow {
  _id: string;
  messageCount: number;
  unreadCount: number;
  hasAttachments: number;
  latestSubject: string;
  latestSnippet: string;
  latestSender: EmailParticipant;
  latestReceivedAt: Date;
  senders: EmailParticipant[];
  recipientLists: EmailParticipant[][];
}

/**
 * Recomputes materialized thread projections from email_message documents.
 * Counters are never incremented — always derived from source messages.
 */
export class ThreadProjectionService {
  /**
   * Recompute and upsert threads for the given conversation IDs.
   */
  static async recompute(
    userId: Types.ObjectId,
    connectedAccountId: Types.ObjectId,
    provider: Provider,
    conversationIds: string[]
  ): Promise<number> {
    try {
      const uniqueIds = [...new Set(conversationIds.filter(Boolean))];
      if (uniqueIds.length === 0) {
        return 0;
      }

      const rows = await EmailMessageModel.aggregate<ThreadAggregationRow>([
        {
          $match: {
            connectedAccountId,
            conversationId: { $in: uniqueIds },
            isDeleted: false,
          },
        },
        { $sort: { receivedAt: -1 } },
        {
          $group: {
            _id: '$conversationId',
            messageCount: { $sum: 1 },
            unreadCount: {
              $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] },
            },
            hasAttachments: { $max: { $cond: ['$hasAttachments', 1, 0] } },
            latestSubject: { $first: '$subject' },
            latestSnippet: { $first: '$snippet' },
            latestSender: { $first: '$sender' },
            latestReceivedAt: { $first: '$receivedAt' },
            senders: { $push: '$sender' },
            recipientLists: { $push: '$to' },
          },
        },
      ]);

      if (rows.length === 0) {
        return 0;
      }

      const ops = rows.map((row) => {
        const upsert: EmailThreadUpsert = {
          userId,
          connectedAccountId,
          provider,
          conversationId: row._id,
          latestSubject: row.latestSubject ?? '',
          latestSnippet: row.latestSnippet ?? '',
          latestSender: row.latestSender ?? { address: 'unknown@unknown' },
          latestReceivedAt: row.latestReceivedAt,
          messageCount: row.messageCount,
          unreadCount: row.unreadCount,
          hasAttachments: Boolean(row.hasAttachments),
          participants: collectParticipants(row.senders, row.recipientLists),
        };

        return {
          updateOne: {
            filter: {
              connectedAccountId,
              conversationId: row._id,
            },
            update: { $set: upsert },
            upsert: true,
          },
        };
      });

      const result = await EmailThreadModel.bulkWrite(ops, { ordered: false });
      return result.upsertedCount + result.modifiedCount;
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ThreadProjectionService',
        method: 'recompute',
        connectedAccountId: String(connectedAccountId),
      });
    }
  }
}

function collectParticipants(
  senders: EmailParticipant[] = [],
  recipientLists: EmailParticipant[][] = []
): EmailParticipant[] {
  const byAddress = new Map<string, EmailParticipant>();

  for (const sender of senders) {
    if (sender?.address) {
      const address = sender.address.toLowerCase();
      byAddress.set(address, {
        address,
        ...(sender.name ? { name: sender.name } : {}),
      });
    }
  }

  for (const recipients of recipientLists) {
    for (const participant of recipients ?? []) {
      if (!participant?.address) {
        continue;
      }
      const address = participant.address.toLowerCase();
      if (!byAddress.has(address)) {
        byAddress.set(address, {
          address,
          ...(participant.name ? { name: participant.name } : {}),
        });
      }
    }
  }

  return [...byAddress.values()].slice(0, SYNC_CONFIG.maxThreadParticipants);
}
