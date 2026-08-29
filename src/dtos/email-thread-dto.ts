import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import { EmailParticipantDto } from './email-message-dto';
import { Provider } from '../types/enums';

/**
 * Thread list / detail response for the thread-first inbox.
 */
export class EmailThreadResponseDto extends BaseDto {
  @Expose()
  userId!: string;

  @Expose()
  connectedAccountId!: string;

  @Expose()
  mailboxId!: string;

  @Expose()
  provider!: Provider;

  @Expose()
  conversationId!: string;

  @Expose()
  latestSubject!: string;

  @Expose()
  latestSnippet!: string;

  @Expose()
  @Type(() => EmailParticipantDto)
  latestSender!: EmailParticipantDto;

  @Expose()
  @Type(() => Date)
  latestReceivedAt!: Date;

  @Expose()
  messageCount!: number;

  @Expose()
  unreadCount!: number;

  @Expose()
  hasAttachments!: boolean;

  @Expose()
  @Type(() => EmailParticipantDto)
  participants!: EmailParticipantDto[];

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}
