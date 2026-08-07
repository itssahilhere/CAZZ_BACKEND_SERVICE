import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import {
  ConnectedAccount,
  ConnectedAccountPushState,
  ConnectedAccountSyncState,
  ConnectedAccountToken,
} from '../interfaces/connected-account-interface';
import {
  ConnectedAccountStatus,
  CONNECTED_ACCOUNT_STATUS_VALUES,
  PROVIDER_VALUES,
  SyncState,
  SYNC_STATE_VALUES,
} from '../types/enums';

const tokenSubdocSchema = new Schema<ConnectedAccountToken>(
  {
    encryptedAccessToken: { type: String, required: true },
    encryptedRefreshToken: { type: String },
    accessTokenExpiresAt: { type: Date },
    encryptionKeyVersion: { type: Number, required: true, default: 1 },
    tokenVersion: { type: Number, required: true, default: 1 },
  },
  { _id: false }
);

const syncStateSubdocSchema = new Schema<ConnectedAccountSyncState>(
  {
    lastSyncAt: { type: Date },
    lastSyncStatus: {
      type: String,
      enum: SYNC_STATE_VALUES,
      default: SyncState.IDLE,
      required: true,
    },
    initialSyncCompletedAt: { type: Date },
    gmailHistoryId: { type: String },
    graphDeltaLink: { type: String },
    lastError: { type: String, maxlength: 500 },
  },
  { _id: false }
);

const pushStateSubdocSchema = new Schema<ConnectedAccountPushState>(
  {
    watchHistoryId: { type: String },
    watchExpiresAt: { type: Date },
    subscriptionId: { type: String },
    subscriptionExpiresAt: { type: Date },
  },
  { _id: false }
);

/**
 * ConnectedAccount schema — linked mailbox with encrypted tokens and sync cursors.
 */
const connectedAccountSchema = new Schema<ConnectedAccount>(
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
    providerAccountId: {
      type: String,
      required: true,
    },
    providerTenantId: {
      type: String,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      trim: true,
    },
    scopes: {
      type: [String],
      default: [],
    },
    token: {
      type: tokenSubdocSchema,
      required: true,
    },
    syncState: {
      type: syncStateSubdocSchema,
      default: () => ({ lastSyncStatus: SyncState.IDLE }),
    },
    pushState: {
      type: pushStateSubdocSchema,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: CONNECTED_ACCOUNT_STATUS_VALUES,
      default: ConnectedAccountStatus.ACTIVE,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.CONNECTED_ACCOUNT,
  }
);

// Prevent the same provider identity from being linked twice
connectedAccountSchema.index(
  { provider: 1, providerTenantId: 1, providerAccountId: 1 },
  { name: 'idx_connected_account_provider_tenant_account_unique', unique: true }
);

// One mailbox address per provider per user
connectedAccountSchema.index(
  { userId: 1, provider: 1, email: 1 },
  { name: 'idx_connected_account_user_provider_email_unique', unique: true }
);

// List connected accounts for a user filtered by status
connectedAccountSchema.index(
  { userId: 1, status: 1 },
  { name: 'idx_connected_account_user_status' }
);

export const ConnectedAccountModel: Model<ConnectedAccount> =
  mongoose.models.ConnectedAccount ||
  mongoose.model<ConnectedAccount>('ConnectedAccount', connectedAccountSchema);
