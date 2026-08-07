import { Types } from 'mongoose';

/**
 * Normalized email participant (sender/recipient).
 */
export interface EmailParticipant {
  name?: string;
  address: string;
}

/**
 * Selected email headers for analysis and display.
 */
export interface EmailHeaders {
  listUnsubscribe?: string;
  listId?: string;
  precedence?: string;
  replyTo?: string;
  messageId?: string;
  inReplyTo?: string;
  references?: string;
}

/**
 * EmailMessage stores synced email metadata (body deferred).
 * For Microsoft Graph, request immutable IDs so providerMessageId stays stable.
 */
export interface EmailMessage {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  providerMessageId: string;
  conversationId?: string;
  subject: string;
  sender: EmailParticipant;
  to: EmailParticipant[];
  cc: EmailParticipant[];
  bcc: EmailParticipant[];
  snippet: string;
  receivedAt: Date;
  labelIds: string[];
  folderId?: string;
  isRead: boolean;
  hasAttachments: boolean;
  headers: EmailHeaders;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating/upserting an email message.
 */
export interface EmailMessageCreate {
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  providerMessageId: string;
  conversationId?: string;
  subject: string;
  sender: EmailParticipant;
  to?: EmailParticipant[];
  cc?: EmailParticipant[];
  bcc?: EmailParticipant[];
  snippet?: string;
  receivedAt: Date;
  labelIds?: string[];
  folderId?: string;
  isRead?: boolean;
  hasAttachments?: boolean;
  headers?: EmailHeaders;
}

/**
 * Fields that can be updated during incremental sync.
 */
export interface EmailMessageUpdate {
  subject?: string;
  labelIds?: string[];
  folderId?: string;
  isRead?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}
