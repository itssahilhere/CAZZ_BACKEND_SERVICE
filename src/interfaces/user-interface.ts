import { Types } from 'mongoose';
import { UserStatus } from '../types/enums';

/**
 * User represents app identity only — NOT which mailboxes they connected.
 *
 * Intentionally has NO provider IDs or OAuth tokens.
 * Those live on ConnectedAccount.
 */
export interface User {
  _id: Types.ObjectId;
  email: string;
  name: string;
  picture?: string;
  status: UserStatus;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating a new user (first OAuth sign-in).
 */
export interface UserCreate {
  email: string;
  name: string;
  picture?: string;
}

/**
 * Fields that can be updated on a user.
 */
export interface UserUpdate {
  name?: string;
  picture?: string;
  status?: UserStatus;
  lastLoginAt?: Date;
}
