import mongoose, { Types } from 'mongoose';
import { ConnectedAccount } from '../interfaces/connected-account-interface';
import { ConnectedAccountModel } from '../models/connected-account-model';
import {
  ConnectedAccountStatus,
  OAuthIntent,
  Provider,
} from '../types/enums';
import { encryptToken } from '../utils/crypto-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';
import { AuthService } from './auth-service';
import { UserService } from './user-service';

export class ConnectedAccountService {
  static async count(userId: string): Promise<number> {
    return ConnectedAccountModel.countDocuments({
      userId: new Types.ObjectId(userId),
      status: ConnectedAccountStatus.ACTIVE,
    });
  }

  static async list(userId: string): Promise<ConnectedAccount[]> {
    return ConnectedAccountModel.find({
      userId: new Types.ObjectId(userId),
      status: ConnectedAccountStatus.ACTIVE,
    }).sort({ createdAt: 1 });
  }

  static async connect(
    userId: string,
    provider: Provider,
    code: string,
    nonce: string
  ): Promise<ConnectedAccount> {
    try {
      const oauthProvider = AuthService.getProvider(provider);
      const tokens = await oauthProvider.exchangeCode(
        code,
        OAuthIntent.CONNECT
      );
      if (!tokens.refreshToken) {
        throw throwError(
          ERROR_MESSAGES.CLIENT_ERRORS.PROVIDER_REFRESH_TOKEN_MISSING
        );
      }
      const refreshToken = tokens.refreshToken;
      const userInfo = await oauthProvider.getUserInfo(tokens, nonce);
      const session = await mongoose.startSession();
      let connectedAccount: ConnectedAccount | undefined;

      try {
        await session.withTransaction(async () => {
          await UserService.linkIdentity(userId, provider, userInfo, session);
          const identityFilter = {
            provider,
            providerTenantId: userInfo.providerTenantId ?? null,
            providerAccountId: userInfo.providerUserId,
          };
          const existing = await ConnectedAccountModel.findOne(
            identityFilter
          ).session(session);

          if (existing && !existing.userId.equals(userId)) {
            throw throwError(
              ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_ALREADY_CONNECTED
            );
          }

          const isPrimary =
            existing?.isPrimary ??
            ((await ConnectedAccountModel.countDocuments({
              userId: new Types.ObjectId(userId),
            }).session(session)) === 0);
          connectedAccount = await ConnectedAccountModel.findOneAndUpdate(
            identityFilter,
            {
              $set: {
                userId: new Types.ObjectId(userId),
                email: userInfo.email,
                displayName: userInfo.name,
                scopes: tokens.scopes,
                status: ConnectedAccountStatus.ACTIVE,
                token: {
                  encryptedAccessToken: encryptToken(tokens.accessToken),
                  encryptedRefreshToken: encryptToken(refreshToken),
                  accessTokenExpiresAt: tokens.expiresAt,
                  encryptionKeyVersion: 1,
                  tokenVersion: (existing?.token.tokenVersion ?? 0) + 1,
                },
              },
              $setOnInsert: { isPrimary },
            },
            { new: true, upsert: true, session, runValidators: true }
          );
        });
      } finally {
        await session.endSession();
      }

      if (!connectedAccount) {
        throw new Error('Mailbox transaction completed without an account');
      }
      return connectedAccount;
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ConnectedAccountService',
        method: 'connect',
        userId,
        provider,
      });
    }
  }

  static async disconnect(userId: string, mailboxId: string): Promise<void> {
    if (!Types.ObjectId.isValid(mailboxId)) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }

    const deleted = await ConnectedAccountModel.findOneAndDelete({
      _id: new Types.ObjectId(mailboxId),
      userId: new Types.ObjectId(userId),
    });
    if (!deleted) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.MAILBOX_NOT_FOUND);
    }
  }
}
