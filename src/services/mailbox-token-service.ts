import { Types } from 'mongoose';
import { SYNC_CONFIG } from '../config/sync-config';
import { ConnectedAccount } from '../interfaces/connected-account-interface';
import { ConnectedAccountModel } from '../models/connected-account-model';
import { decryptToken, encryptToken } from '../utils/crypto-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';
import { AuthService } from './auth-service';

/**
 * Resolves a usable provider access token for a connected mailbox.
 * Refreshes and re-encrypts when the stored token is near expiry.
 */
export class MailboxTokenService {
  /**
   * Return a plaintext access token, refreshing if needed.
   * The plaintext token is never persisted.
   */
  static async getAccessToken(account: ConnectedAccount): Promise<string> {
    try {
      const expiresAt = account.token.accessTokenExpiresAt;
      const needsRefresh =
        !expiresAt ||
        expiresAt.getTime() <= Date.now() + SYNC_CONFIG.tokenExpirySkewMs;

      if (!needsRefresh) {
        return decryptToken(account.token.encryptedAccessToken);
      }

      if (!account.token.encryptedRefreshToken) {
        throw throwError(
          ERROR_MESSAGES.CLIENT_ERRORS.PROVIDER_REFRESH_TOKEN_MISSING
        );
      }

      const refreshToken = decryptToken(account.token.encryptedRefreshToken);
      const oauthProvider = AuthService.getProvider(account.provider);
      const refreshed = await oauthProvider.refreshAccessToken(refreshToken);

      const nextRefreshToken = refreshed.refreshToken ?? refreshToken;
      const updated = await ConnectedAccountModel.findByIdAndUpdate(
        account._id,
        {
          $set: {
            'token.encryptedAccessToken': encryptToken(refreshed.accessToken),
            'token.encryptedRefreshToken': encryptToken(nextRefreshToken),
            'token.accessTokenExpiresAt': refreshed.expiresAt,
            'token.tokenVersion': account.token.tokenVersion + 1,
            ...(refreshed.scopes.length > 0
              ? { scopes: refreshed.scopes }
              : {}),
          },
        },
        { new: true }
      );

      if (!updated) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
      }

      account.token = updated.token;
      if (refreshed.scopes.length > 0) {
        account.scopes = updated.scopes;
      }

      return refreshed.accessToken;
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'MailboxTokenService',
        method: 'getAccessToken',
        accountId: String(account._id),
      });
    }
  }

  /**
   * Load an owned mailbox and return a usable access token.
   */
  static async getAccessTokenForMailbox(
    userId: string,
    mailboxId: string
  ): Promise<{ account: ConnectedAccount; accessToken: string }> {
    if (!Types.ObjectId.isValid(mailboxId)) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }

    const account = await ConnectedAccountModel.findOne({
      _id: new Types.ObjectId(mailboxId),
      userId: new Types.ObjectId(userId),
    });

    if (!account) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }

    const accessToken = await this.getAccessToken(account);
    return { account, accessToken };
  }
}
