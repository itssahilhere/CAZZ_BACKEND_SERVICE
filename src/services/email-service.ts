import { Types } from 'mongoose';
import { EmailMessage } from '../interfaces/email-message-interface';
import { ConnectedAccountModel } from '../models/connected-account-model';
import { EmailMessageModel } from '../models/email-message-model';
import { ConnectedAccountStatus } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';
import { MailboxTokenService } from './mailbox-token-service';
import { SyncRunner } from './sync-runner';

/**
 * Email detail queries with lazy body + attachment caching.
 */
export class EmailService {
  /**
   * Return full email details. Fetches and caches body on first open.
   */
  static async getById(
    userId: string,
    emailId: string
  ): Promise<EmailMessage> {
    try {
      if (!Types.ObjectId.isValid(emailId)) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.EMAIL_NOT_FOUND);
      }

      const message = await EmailMessageModel.findOne({
        _id: new Types.ObjectId(emailId),
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      });

      if (!message) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.EMAIL_NOT_FOUND);
      }

      if (message.bodyFetchedAt) {
        return message;
      }

      const account = await ConnectedAccountModel.findOne({
        _id: message.connectedAccountId,
        userId: new Types.ObjectId(userId),
        status: ConnectedAccountStatus.ACTIVE,
      });

      if (!account) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
      }

      const accessToken = await MailboxTokenService.getAccessToken(account);
      const provider = SyncRunner.getProvider(account.provider);
      const content = await provider.getMessageContent(
        accessToken,
        message.providerMessageId
      );

      const updated = await EmailMessageModel.findOneAndUpdate(
        { _id: message._id, userId: new Types.ObjectId(userId) },
        {
          $set: {
            bodyHtml: content.bodyHtml,
            bodyText: content.bodyText,
            attachments: content.attachments,
            hasAttachments:
              content.attachments.length > 0 || message.hasAttachments,
            bodyFetchedAt: new Date(),
          },
        },
        { new: true }
      );

      if (!updated) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.EMAIL_NOT_FOUND);
      }

      return updated;
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'EmailService',
        method: 'getById',
        userId,
        emailId,
      });
    }
  }
}
