import { Types } from 'mongoose';
import { SYNC_CONFIG } from '../config/sync-config';
import { EmailMessage } from '../interfaces/email-message-interface';
import { EmailThread } from '../interfaces/email-thread-interface';
import { EmailMessageModel } from '../models/email-message-model';
import { EmailThreadModel } from '../models/email-thread-model';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';

export interface PaginationInput {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Thread-first inbox queries scoped to the authenticated user.
 */
export class ThreadService {
  static async list(
    userId: string,
    options: PaginationInput & { mailboxId?: string } = {}
  ): Promise<PaginatedResult<EmailThread>> {
    try {
      const page = normalizePage(options.page);
      const limit = normalizeLimit(options.limit);
      const filter: Record<string, unknown> = {
        userId: new Types.ObjectId(userId),
      };

      if (options.mailboxId) {
        if (!Types.ObjectId.isValid(options.mailboxId)) {
          throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
        }
        filter.connectedAccountId = new Types.ObjectId(options.mailboxId);
      }

      const [items, total] = await Promise.all([
        EmailThreadModel.find(filter)
          .sort({ latestReceivedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        EmailThreadModel.countDocuments(filter),
      ]);

      return {
        items: items as EmailThread[],
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 0,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ThreadService',
        method: 'list',
        userId,
      });
    }
  }

  static async getById(
    userId: string,
    threadId: string
  ): Promise<EmailThread> {
    try {
      if (!Types.ObjectId.isValid(threadId)) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.THREAD_NOT_FOUND);
      }

      const thread = await EmailThreadModel.findOne({
        _id: new Types.ObjectId(threadId),
        userId: new Types.ObjectId(userId),
      }).lean();

      if (!thread) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.THREAD_NOT_FOUND);
      }

      return thread as EmailThread;
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ThreadService',
        method: 'getById',
        userId,
        threadId,
      });
    }
  }

  static async listMessages(
    userId: string,
    threadId: string,
    options: PaginationInput = {}
  ): Promise<PaginatedResult<EmailMessage>> {
    try {
      const thread = await this.getById(userId, threadId);
      const page = normalizePage(options.page);
      const limit = normalizeLimit(options.limit);
      const filter = {
        connectedAccountId: thread.connectedAccountId,
        conversationId: thread.conversationId,
        isDeleted: false,
      };

      const [items, total] = await Promise.all([
        EmailMessageModel.find(filter)
          .sort({ receivedAt: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        EmailMessageModel.countDocuments(filter),
      ]);

      return {
        items: items as EmailMessage[],
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 0,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ThreadService',
        method: 'listMessages',
        userId,
        threadId,
      });
    }
  }
}

function normalizePage(page?: number): number {
  if (!page || page < 1) {
    return 1;
  }
  return Math.floor(page);
}

function normalizeLimit(limit?: number): number {
  if (!limit || limit < 1) {
    return SYNC_CONFIG.defaultPageSize;
  }
  return Math.min(Math.floor(limit), SYNC_CONFIG.maxPageSize);
}
