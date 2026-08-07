import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import { ConnectedAccountStatus, Provider, SyncState } from '../types/enums';

/**
 * Safe sync-status summary for API clients.
 * Does not expose provider cursors or token material.
 */
export class ConnectedAccountSyncStateDto {
  @Expose()
  lastSyncAt?: Date;

  @Expose()
  lastSyncStatus!: SyncState;

  @Expose()
  initialSyncCompletedAt?: Date;

  @Expose()
  lastError?: string;
}

/**
 * Connected account response — never includes the `token` subdocument.
 */
export class ConnectedAccountResponseDto extends BaseDto {
  @Expose()
  userId!: string;

  @Expose()
  provider!: Provider;

  @Expose()
  email!: string;

  @Expose()
  displayName?: string;

  @Expose()
  scopes!: string[];

  @Expose()
  isPrimary!: boolean;

  @Expose()
  status!: ConnectedAccountStatus;

  @Expose()
  @Type(() => ConnectedAccountSyncStateDto)
  syncState!: ConnectedAccountSyncStateDto;

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}
