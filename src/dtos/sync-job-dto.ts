import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import { Provider, SyncJobStatus, SyncKind } from '../types/enums';

export class SyncJobCheckpointDto {
  @Expose()
  pageToken?: string;

  @Expose()
  historyId?: string;

  @Expose()
  deltaLink?: string;
}

export class SyncJobStatsDto {
  @Expose()
  listed!: number;

  @Expose()
  fetched!: number;

  @Expose()
  upserted!: number;

  @Expose()
  deleted!: number;
}

export class SyncJobErrorDto {
  @Expose()
  code!: string;

  @Expose()
  message!: string;

  @Expose()
  retryable!: boolean;
}

/**
 * Sync job response for API clients.
 */
export class SyncJobResponseDto extends BaseDto {
  @Expose()
  userId!: string;

  @Expose()
  connectedAccountId!: string;

  @Expose()
  provider!: Provider;

  @Expose()
  kind!: SyncKind;

  @Expose()
  status!: SyncJobStatus;

  @Expose()
  @Type(() => SyncJobCheckpointDto)
  checkpoint!: SyncJobCheckpointDto;

  @Expose()
  @Type(() => SyncJobStatsDto)
  stats!: SyncJobStatsDto;

  @Expose()
  @Type(() => SyncJobErrorDto)
  error?: SyncJobErrorDto;

  @Expose()
  @Type(() => Date)
  expiresAt!: Date;

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}
