import { Types } from 'mongoose';
import { Provider } from '../types/enums';

/**
 * Maps one external OAuth identity to one application user.
 */
export interface UserIdentity {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  provider: Provider;
  providerUserId: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserIdentityCreate {
  userId: Types.ObjectId;
  provider: Provider;
  providerUserId: string;
  email: string;
}
