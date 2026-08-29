import { EmailAttachment } from './email-attachment-interface';
import {
  EmailHeaders,
  EmailParticipant,
} from './email-message-interface';
import { EmailImportance, Provider } from '../types/enums';

/**
 * Provider-neutral message metadata returned by listInboxMessages.
 * Bodies are never included here — sync stores metadata only.
 */
export interface NormalizedEmailMessage {
  providerMessageId: string;
  conversationId: string;
  subject: string;
  sender: EmailParticipant;
  to: EmailParticipant[];
  cc: EmailParticipant[];
  bcc: EmailParticipant[];
  snippet: string;
  bodyPreview: string;
  receivedAt: Date;
  labelIds: string[];
  folderId?: string;
  isRead: boolean;
  starred: boolean;
  importance: EmailImportance;
  hasAttachments: boolean;
  headers: EmailHeaders;
}

/**
 * Full content fetched lazily when opening an email.
 */
export interface NormalizedEmailContent {
  bodyHtml?: string;
  bodyText?: string;
  attachments: EmailAttachment[];
}

export interface ListMessagesOptions {
  /** Max messages to return in this page (capped by remaining sync budget). */
  maxResults: number;
  /** Opaque provider page token from a previous ListMessagesResult. */
  pageToken?: string;
}

export interface ListMessagesResult {
  messages: NormalizedEmailMessage[];
  nextPageToken?: string;
}

/**
 * Durable incremental sync cursors captured after a successful initial sync.
 * Graph deltaLink is left unset until the incremental module.
 */
export interface SyncCursor {
  gmailHistoryId?: string;
  graphDeltaLink?: string;
}

/**
 * Provider-independent email API used by sync and lazy body loading.
 * Business logic must not import Gmail or Graph SDK types.
 */
export interface EmailProvider {
  readonly provider: Provider;

  listInboxMessages(
    accessToken: string,
    options: ListMessagesOptions
  ): Promise<ListMessagesResult>;

  getMessageContent(
    accessToken: string,
    providerMessageId: string
  ): Promise<NormalizedEmailContent>;

  getIncrementalCursor(accessToken: string): Promise<SyncCursor>;
}
