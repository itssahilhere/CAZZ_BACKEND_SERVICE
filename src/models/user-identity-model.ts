import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import { UserIdentity } from '../interfaces/user-identity-interface';
import { PROVIDER_VALUES } from '../types/enums';

const userIdentitySchema = new Schema<UserIdentity>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: String,
      enum: PROVIDER_VALUES,
      required: true,
    },
    providerUserId: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.USER_IDENTITY,
  }
);

// Resolve a provider login and prevent one provider identity linking twice
userIdentitySchema.index(
  { provider: 1, providerUserId: 1 },
  { name: 'idx_user_identity_provider_account_unique', unique: true }
);

// List identities explicitly linked to one application user
userIdentitySchema.index(
  { userId: 1 },
  { name: 'idx_user_identity_user' }
);

export const UserIdentityModel: Model<UserIdentity> =
  mongoose.models.UserIdentity ||
  mongoose.model<UserIdentity>('UserIdentity', userIdentitySchema);
