import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import { EmailImportance } from '../types/enums';

export class EmailParticipantDto {
  @Expose()
  name?: string;

  @Expose()
  address!: string;
}

export class EmailHeadersDto {
  @Expose()
  listUnsubscribe?: string;

  @Expose()
  listId?: string;

  @Expose()
  precedence?: string;

  @Expose()
  replyTo?: string;

  @Expose()
  messageId?: string;

  @Expose()
  inReplyTo?: string;

  @Expose()
  references?: string;
}

/**
 * Email message metadata response (no body content).
 */
export class EmailMessageResponseDto extends BaseDto {
  @Expose()
  userId!: string;

  @Expose()
  connectedAccountId!: string;

  @Expose()
  providerMessageId!: string;

  @Expose()
  conversationId?: string;

  @Expose()
  subject!: string;

  @Expose()
  @Type(() => EmailParticipantDto)
  sender!: EmailParticipantDto;

  @Expose()
  @Type(() => EmailParticipantDto)
  to!: EmailParticipantDto[];

  @Expose()
  @Type(() => EmailParticipantDto)
  cc!: EmailParticipantDto[];

  @Expose()
  @Type(() => EmailParticipantDto)
  bcc!: EmailParticipantDto[];

  @Expose()
  snippet!: string;

  @Expose()
  bodyPreview?: string;

  @Expose()
  @Type(() => Date)
  receivedAt!: Date;

  @Expose()
  labelIds!: string[];

  @Expose()
  folderId?: string;

  @Expose()
  isRead!: boolean;

  @Expose()
  starred!: boolean;

  @Expose()
  importance!: EmailImportance;

  @Expose()
  hasAttachments!: boolean;

  @Expose()
  @Type(() => EmailHeadersDto)
  headers!: EmailHeadersDto;

  @Expose()
  isDeleted!: boolean;

  @Expose()
  deletedAt?: Date;

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}
