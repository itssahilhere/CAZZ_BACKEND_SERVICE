import { Types } from 'mongoose';
import { EmailImportance } from '../types/enums';
import { EmailAttachment } from './email-attachment-interface';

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
 * EmailMessage stores synced email metadata.
 * Full body fields are populated lazily on first open, not during sync.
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
  bodyPreview?: string;
  receivedAt: Date;
  labelIds: string[];
  folderId?: string;
  isRead: boolean;
  starred: boolean;
  importance: EmailImportance;
  hasAttachments: boolean;
  headers: EmailHeaders;
  attachments: EmailAttachment[];
  bodyHtml?: string;
  bodyText?: string;
  bodyFetchedAt?: Date;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating/upserting an email message (metadata only).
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
  bodyPreview?: string;
  receivedAt: Date;
  labelIds?: string[];
  folderId?: string;
  isRead?: boolean;
  starred?: boolean;
  importance?: EmailImportance;
  hasAttachments?: boolean;
  headers?: EmailHeaders;
}

/**
 * Fields that can be updated during incremental sync or lazy body fetch.
 */
export interface EmailMessageUpdate {
  subject?: string;
  labelIds?: string[];
  folderId?: string;
  isRead?: boolean;
  starred?: boolean;
  importance?: EmailImportance;
  isDeleted?: boolean;
  deletedAt?: Date;
  attachments?: EmailAttachment[];
  bodyHtml?: string;
  bodyText?: string;
  bodyFetchedAt?: Date;
}
