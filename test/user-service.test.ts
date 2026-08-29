import mongoose, { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OAuthUserInfo } from '../src/interfaces/oauth-interface';
import { UserIdentityModel } from '../src/models/user-identity-model';
import { UserModel } from '../src/models/user-model';
import { UserService } from '../src/services/user-service';
import { Provider, UserStatus } from '../src/types/enums';

const userInfo: OAuthUserInfo = {
  providerUserId: 'google-user-1',
  email: 'user@example.com',
  name: 'Example User',
  emailVerified: true,
};

const user = {
  _id: new Types.ObjectId(),
  email: userInfo.email,
  name: userInfo.name,
  status: UserStatus.ACTIVE,
  createdAt: new Date(),
  updatedAt: new Date(),
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UserService.findOrCreateByIdentity', () => {
  it('returns the existing user for a known provider identity', async () => {
    vi.spyOn(UserIdentityModel, 'findOne').mockResolvedValue({
      userId: user._id,
    } as never);
    vi.spyOn(UserModel, 'findByIdAndUpdate').mockResolvedValue(user as never);

    const result = await UserService.findOrCreateByIdentity(
      Provider.GOOGLE,
      userInfo
    );

    expect(result._id).toEqual(user._id);
    expect(UserModel.findByIdAndUpdate).toHaveBeenCalledOnce();
  });

  it('creates a user and identity together for a new provider identity', async () => {
    vi.spyOn(UserIdentityModel, 'findOne').mockResolvedValue(null);
    const withTransaction = vi.fn(async (work: () => Promise<void>) => work());
    const endSession = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(mongoose, 'startSession').mockResolvedValue({
      withTransaction,
      endSession,
    } as never);
    vi.spyOn(UserModel, 'exists').mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    } as never);
    vi.spyOn(UserModel, 'create').mockResolvedValue([user] as never);
    vi.spyOn(UserIdentityModel, 'create').mockResolvedValue([] as never);

    const result = await UserService.findOrCreateByIdentity(
      Provider.GOOGLE,
      userInfo
    );

    expect(result._id).toEqual(user._id);
    expect(UserModel.create).toHaveBeenCalledOnce();
    expect(UserIdentityModel.create).toHaveBeenCalledOnce();
    expect(endSession).toHaveBeenCalledOnce();
  });
});
