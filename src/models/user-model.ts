import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import { User } from '../interfaces/user-interface';
import { UserStatus, USER_STATUS_VALUES } from '../types/enums';

/**
 * User schema — app identity only (no OAuth tokens or provider IDs).
 */
const userSchema = new Schema<User>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    picture: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: USER_STATUS_VALUES,
      default: UserStatus.ACTIVE,
      required: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.USER,
  }
);

// Login / identity lookup by email
userSchema.index({ email: 1 }, { name: 'idx_user_email_unique', unique: true });

export const UserModel: Model<User> =
  mongoose.models.User || mongoose.model<User>('User', userSchema);
