import { SYNC_CONFIG } from '../config/sync-config';
import { EmailAttachment } from '../interfaces/email-attachment-interface';
import {
  EmailProvider,
  ListMessagesOptions,
  ListMessagesResult,
  NormalizedEmailContent,
  NormalizedEmailMessage,
  SyncCursor,
} from '../interfaces/email-provider-interface';
import { EmailHeaders } from '../interfaces/email-message-interface';
import { EmailImportance, Provider } from '../types/enums';
import {
  htmlToPlainPreview,
  mapWithConcurrency,
  parseAddressList,
  parseEmailAddress,
  truncatePreview,
} from '../utils/email-normalize-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

interface GmailListResponse {
  messages?: Array<{ id: string; threadId: string }>;
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

interface GmailHeader {
  name: string;
  value: string;
}

interface GmailBody {
  data?: string;
  size?: number;
  attachmentId?: string;
}

interface GmailPart {
  partId?: string;
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: GmailBody;
  parts?: GmailPart[];
}

interface GmailMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: GmailPart;
}

interface GmailProfile {
  historyId?: string;
}

/**
 * Gmail adapter — hides list+get fan-out behind EmailProvider.
 */
export class GoogleEmailProvider implements EmailProvider {
  readonly provider = Provider.GOOGLE;

  async listInboxMessages(
    accessToken: string,
    options: ListMessagesOptions
  ): Promise<ListMessagesResult> {
    try {
      const maxResults = Math.min(
        options.maxResults,
        SYNC_CONFIG.listPageSize
      );
      const params = new URLSearchParams({
        labelIds: 'INBOX',
        maxResults: String(maxResults),
      });
      if (options.pageToken) {
        params.set('pageToken', options.pageToken);
      }

      const list = await this.gmailFetch<GmailListResponse>(
        accessToken,
        `/messages?${params.toString()}`
      );

      const stubs = list.messages ?? [];
      const messages = await mapWithConcurrency(
        stubs,
        SYNC_CONFIG.fetchConcurrency,
        async (stub) => this.fetchAndNormalize(accessToken, stub.id)
      );

      return {
        messages: messages.filter(
          (message): message is NormalizedEmailMessage => message !== null
        ),
        nextPageToken: list.nextPageToken,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleEmailProvider', method: 'listInboxMessages' },
        ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR
      );
    }
  }

  async getMessageContent(
    accessToken: string,
    providerMessageId: string
  ): Promise<NormalizedEmailContent> {
    try {
      const message = await this.gmailFetch<GmailMessage>(
        accessToken,
        `/messages/${encodeURIComponent(providerMessageId)}?format=full`
      );
      const extracted = extractBodiesAndAttachments(message.payload);
      return {
        bodyHtml: extracted.bodyHtml,
        bodyText: extracted.bodyText,
        attachments: extracted.attachments,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleEmailProvider', method: 'getMessageContent' },
        ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR
      );
    }
  }

  async getIncrementalCursor(accessToken: string): Promise<SyncCursor> {
    try {
      const profile = await this.gmailFetch<GmailProfile>(
        accessToken,
        '/profile'
      );
      return { gmailHistoryId: profile.historyId };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleEmailProvider', method: 'getIncrementalCursor' },
        ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR
      );
    }
  }

  private async fetchAndNormalize(
    accessToken: string,
    messageId: string
  ): Promise<NormalizedEmailMessage | null> {
    const message = await this.gmailFetch<GmailMessage>(
      accessToken,
      `/messages/${encodeURIComponent(messageId)}?format=full`
    );
    return normalizeGmailMessage(message);
  }

  private async gmailFetch<T>(
    accessToken: string,
    path: string
  ): Promise<T> {
    const response = await fetch(`${GMAIL_API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const retryable = response.status === 429 || response.status >= 500;
      const error = throwError(ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR);
      (error as Error & { retryable?: boolean; status?: number }).retryable =
        retryable;
      (error as Error & { status?: number }).status = response.status;
      throw error;
    }

    return (await response.json()) as T;
  }
}

export function normalizeGmailMessage(
  message: GmailMessage
): NormalizedEmailMessage | null {
  if (!message.id || !message.threadId) {
    return null;
  }

  const headers = headerMap(message.payload?.headers ?? []);
  const labelIds = message.labelIds ?? [];
  const extracted = extractBodiesAndAttachments(message.payload);
  const snippet = message.snippet ?? '';
  const bodyPreview =
    extracted.bodyText
      ? truncatePreview(extracted.bodyText)
      : extracted.bodyHtml
        ? htmlToPlainPreview(extracted.bodyHtml)
        : truncatePreview(snippet);

  const sender =
    parseEmailAddress(headers.from) ??
    ({ address: 'unknown@unknown' } as const);

  return {
    providerMessageId: message.id,
    conversationId: message.threadId,
    subject: headers.subject ?? '(no subject)',
    sender,
    to: parseAddressList(headers.to),
    cc: parseAddressList(headers.cc),
    bcc: parseAddressList(headers.bcc),
    snippet,
    bodyPreview,
    receivedAt: message.internalDate
      ? new Date(Number(message.internalDate))
      : new Date(),
    labelIds,
    isRead: !labelIds.includes('UNREAD'),
    starred: labelIds.includes('STARRED'),
    importance: labelIds.includes('IMPORTANT')
      ? EmailImportance.HIGH
      : EmailImportance.NORMAL,
    hasAttachments: extracted.attachments.length > 0 || extracted.hasAttachmentParts,
    headers: mapSelectedHeaders(headers),
  };
}

function headerMap(headers: GmailHeader[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const header of headers) {
    map[header.name.toLowerCase()] = header.value;
  }
  return map;
}

function mapSelectedHeaders(headers: Record<string, string>): EmailHeaders {
  return {
    listUnsubscribe: headers['list-unsubscribe'],
    listId: headers['list-id'],
    precedence: headers.precedence,
    replyTo: headers['reply-to'],
    messageId: headers['message-id'],
    inReplyTo: headers['in-reply-to'],
    references: headers.references,
  };
}

interface ExtractedPayload {
  bodyHtml?: string;
  bodyText?: string;
  attachments: EmailAttachment[];
  hasAttachmentParts: boolean;
}

function extractBodiesAndAttachments(
  part?: GmailPart
): ExtractedPayload {
  const result: ExtractedPayload = {
    attachments: [],
    hasAttachmentParts: false,
  };

  if (!part) {
    return result;
  }

  walkParts(part, result);
  return result;
}

function walkParts(part: GmailPart, result: ExtractedPayload): void {
  const filename = part.filename?.trim() ?? '';
  const mimeType = part.mimeType ?? 'application/octet-stream';
  const body = part.body;

  if (filename && body?.attachmentId) {
    result.attachments.push({
      providerAttachmentId: body.attachmentId,
      filename,
      mimeType,
      sizeBytes: body.size ?? 0,
      isInline: Boolean(
        (part.headers ?? []).find(
          (h) =>
            h.name.toLowerCase() === 'content-disposition' &&
            h.value.toLowerCase().includes('inline')
        )
      ),
      contentId: (part.headers ?? []).find(
        (h) => h.name.toLowerCase() === 'content-id'
      )?.value,
    });
    result.hasAttachmentParts = true;
  } else if (filename || body?.attachmentId) {
    result.hasAttachmentParts = true;
  }

  if (!filename && body?.data) {
    const decoded = decodeBase64Url(body.data);
    if (mimeType === 'text/plain' && !result.bodyText) {
      result.bodyText = decoded;
    } else if (mimeType === 'text/html' && !result.bodyHtml) {
      result.bodyHtml = decoded;
    }
  }

  for (const child of part.parts ?? []) {
    walkParts(child, result);
  }
}

function decodeBase64Url(data: string): string {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}
