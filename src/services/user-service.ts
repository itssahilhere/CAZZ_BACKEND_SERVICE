import mongoose, { ClientSession, Types } from 'mongoose';
import { OAuthUserInfo } from '../interfaces/oauth-interface';
import { User } from '../interfaces/user-interface';
import { UserIdentityModel } from '../models/user-identity-model';
import { UserModel } from '../models/user-model';
import { Provider } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';

export class UserService {
  static async findOrCreateByIdentity(
    provider: Provider,
    userInfo: OAuthUserInfo
  ): Promise<User> {
    try {
      this.ensureVerifiedEmail(userInfo);
      const existingIdentity = await UserIdentityModel.findOne({
        provider,
        providerUserId: userInfo.providerUserId,
      });

      if (existingIdentity) {
        const user = await UserModel.findByIdAndUpdate(
          existingIdentity.userId,
          {
            $set: {
              name: userInfo.name,
              picture: userInfo.picture,
              lastLoginAt: new Date(),
            },
          },
          { new: true }
        );
        if (!user) {
          throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.USER_NOT_FOUND);
        }
        return user;
      }

      return await this.createUserWithIdentity(provider, userInfo);
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'UserService',
        method: 'findOrCreateByIdentity',
        provider,
      });
    }
  }

  static async linkIdentity(
    userId: string,
    provider: Provider,
    userInfo: OAuthUserInfo,
    session?: ClientSession
  ): Promise<void> {
    this.ensureVerifiedEmail(userInfo);
    const existingIdentity = await UserIdentityModel.findOne({
      provider,
      providerUserId: userInfo.providerUserId,
    }).session(session ?? null);

    if (existingIdentity) {
      if (!existingIdentity.userId.equals(userId)) {
        throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.IDENTITY_ALREADY_LINKED);
      }
      return;
    }

    await UserIdentityModel.create(
      [
        {
          userId: new Types.ObjectId(userId),
          provider,
          providerUserId: userInfo.providerUserId,
          email: userInfo.email,
        },
      ],
      session ? { session } : undefined
    );
  }

  static async getById(userId: string): Promise<User> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.USER_NOT_FOUND);
    }
    return user;
  }

  private static ensureVerifiedEmail(userInfo: OAuthUserInfo): void {
    if (!userInfo.emailVerified) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.EMAIL_NOT_VERIFIED);
    }
  }

  private static async createUserWithIdentity(
    provider: Provider,
    userInfo: OAuthUserInfo
  ): Promise<User> {
    const session = await mongoose.startSession();
    let createdUser: User | undefined;

    try {
      await session.withTransaction(async () => {
        const emailExists = await UserModel.exists({
          email: userInfo.email.toLowerCase(),
        }).session(session);
        if (emailExists) {
          throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.IDENTITY_LINK_REQUIRED);
        }

        const [user] = await UserModel.create(
          [
            {
              email: userInfo.email,
              name: userInfo.name,
              picture: userInfo.picture,
              lastLoginAt: new Date(),
            },
          ],
          { session }
        );
        await UserIdentityModel.create(
          [
            {
              userId: user._id,
              provider,
              providerUserId: userInfo.providerUserId,
              email: userInfo.email,
            },
          ],
          { session }
        );
        createdUser = user;
      });
    } finally {
      await session.endSession();
    }

    if (!createdUser) {
      throw new Error('User transaction completed without creating a user');
    }
    return createdUser;
  }
}
