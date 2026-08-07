import { Types } from 'mongoose';
import { ConnectedAccountStatus, Provider, SyncState } from '../types/enums';

/**
 * Encrypted OAuth token storage.
 * Field names use "encrypted" prefix intentionally — never store plaintext tokens.
 */
export interface ConnectedAccountToken {
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  accessTokenExpiresAt?: Date;
  encryptionKeyVersion: number;
  tokenVersion: number;
}

/**
 * Sync state persisted on the connected account.
 * Holds the authoritative incremental cursor.
 */
export interface ConnectedAccountSyncState {
  lastSyncAt?: Date;
  lastSyncStatus: SyncState;
  initialSyncCompletedAt?: Date;
  gmailHistoryId?: string;
  graphDeltaLink?: string;
  lastError?: string;
}

/**
 * Push notification subscription state.
 */
export interface ConnectedAccountPushState {
  watchHistoryId?: string;
  watchExpiresAt?: Date;
  subscriptionId?: string;
  subscriptionExpiresAt?: Date;
}

/**
 * ConnectedAccount represents a linked email mailbox.
 * One User can have multiple ConnectedAccounts across providers.
 * Never auto-merge accounts by matching email alone.
 */
export interface ConnectedAccount {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  provider: Provider;
  providerAccountId: string;
  providerTenantId?: string;
  email: string;
  displayName?: string;
  scopes: string[];
  token: ConnectedAccountToken;
  syncState: ConnectedAccountSyncState;
  pushState?: ConnectedAccountPushState;
  isPrimary: boolean;
  status: ConnectedAccountStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating a connected account after OAuth.
 */
export interface ConnectedAccountCreate {
  userId: Types.ObjectId;
  provider: Provider;
  providerAccountId: string;
  providerTenantId?: string;
  email: string;
  displayName?: string;
  scopes: string[];
  token: ConnectedAccountToken;
  isPrimary?: boolean;
}

/**
 * Fields that can be updated on a connected account.
 */
export interface ConnectedAccountUpdate {
  displayName?: string;
  scopes?: string[];
  token?: ConnectedAccountToken;
  syncState?: Partial<ConnectedAccountSyncState>;
  pushState?: Partial<ConnectedAccountPushState>;
  isPrimary?: boolean;
  status?: ConnectedAccountStatus;
}
