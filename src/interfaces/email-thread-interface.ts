import { Types } from 'mongoose';
import { Provider } from '../types/enums';
import { EmailParticipant } from './email-message-interface';

/**
 * Materialized conversation thread for the thread-first inbox.
 * Counters and latest* fields are recomputed from email_message, never incremented.
 */
export interface EmailThread {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  provider: Provider;
  conversationId: string;
  latestSubject: string;
  latestSnippet: string;
  latestSender: EmailParticipant;
  latestReceivedAt: Date;
  messageCount: number;
  unreadCount: number;
  hasAttachments: boolean;
  participants: EmailParticipant[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input used when upserting a recomputed thread projection.
 */
export interface EmailThreadUpsert {
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  provider: Provider;
  conversationId: string;
  latestSubject: string;
  latestSnippet: string;
  latestSender: EmailParticipant;
  latestReceivedAt: Date;
  messageCount: number;
  unreadCount: number;
  hasAttachments: boolean;
  participants: EmailParticipant[];
}
