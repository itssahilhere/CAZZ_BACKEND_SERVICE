import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import {
  EmailHeadersDto,
  EmailParticipantDto,
} from './email-message-dto';
import { EmailImportance } from '../types/enums';

export class EmailAttachmentDto {
  @Expose()
  providerAttachmentId!: string;

  @Expose()
  filename!: string;

  @Expose()
  mimeType!: string;

  @Expose()
  sizeBytes!: number;

  @Expose()
  isInline!: boolean;

  @Expose()
  contentId?: string;
}

/**
 * Full email detail including lazily fetched body.
 */
export class EmailDetailResponseDto extends BaseDto {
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
  @Type(() => EmailAttachmentDto)
  attachments!: EmailAttachmentDto[];

  @Expose()
  bodyHtml?: string;

  @Expose()
  bodyText?: string;

  @Expose()
  @Type(() => Date)
  bodyFetchedAt?: Date;

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}

/**
 * Lightweight message row inside a thread (no body).
 */
export class EmailMessageListItemDto extends BaseDto {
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
  snippet!: string;

  @Expose()
  bodyPreview?: string;

  @Expose()
  @Type(() => Date)
  receivedAt!: Date;

  @Expose()
  isRead!: boolean;

  @Expose()
  starred!: boolean;

  @Expose()
  importance!: EmailImportance;

  @Expose()
  hasAttachments!: boolean;
}
