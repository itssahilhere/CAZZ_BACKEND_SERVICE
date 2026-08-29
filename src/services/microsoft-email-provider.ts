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
import { EmailHeaders, EmailParticipant } from '../interfaces/email-message-interface';
import { EmailImportance, Provider } from '../types/enums';
import {
  htmlToPlainPreview,
  truncatePreview,
} from '../utils/email-normalize-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { throwError } from '../utils/errors-utils';

const GRAPH_API_BASE = 'https://graph.microsoft.com/v1.0';

interface GraphEmailAddress {
  name?: string;
  address?: string;
}

interface GraphRecipient {
  emailAddress?: GraphEmailAddress;
}

interface GraphBody {
  contentType?: string;
  content?: string;
}

interface GraphAttachment {
  id?: string;
  name?: string;
  contentType?: string;
  size?: number;
  isInline?: boolean;
  contentId?: string;
  '@odata.type'?: string;
}

interface GraphMessage {
  id: string;
  conversationId?: string;
  subject?: string;
  bodyPreview?: string;
  receivedDateTime?: string;
  isRead?: boolean;
  flag?: { flagStatus?: string };
  importance?: string;
  hasAttachments?: boolean;
  from?: GraphRecipient;
  toRecipients?: GraphRecipient[];
  ccRecipients?: GraphRecipient[];
  bccRecipients?: GraphRecipient[];
  internetMessageId?: string;
  body?: GraphBody;
  parentFolderId?: string;
}

interface GraphListResponse {
  value?: GraphMessage[];
  '@odata.nextLink'?: string;
}

const MESSAGE_SELECT = [
  'id',
  'conversationId',
  'subject',
  'bodyPreview',
  'receivedDateTime',
  'isRead',
  'flag',
  'importance',
  'hasAttachments',
  'from',
  'toRecipients',
  'ccRecipients',
  'bccRecipients',
  'internetMessageId',
  'parentFolderId',
].join(',');

/**
 * Microsoft Graph adapter — list returns full metadata in one call.
 */
export class MicrosoftEmailProvider implements EmailProvider {
  readonly provider = Provider.MICROSOFT;

  async listInboxMessages(
    accessToken: string,
    options: ListMessagesOptions
  ): Promise<ListMessagesResult> {
    try {
      let url: string;
      if (options.pageToken) {
        url = options.pageToken;
      } else {
        const maxResults = Math.min(
          options.maxResults,
          SYNC_CONFIG.listPageSize
        );
        const params = new URLSearchParams({
          $top: String(maxResults),
          $orderby: 'receivedDateTime desc',
          $select: MESSAGE_SELECT,
        });
        url = `${GRAPH_API_BASE}/me/mailFolders/inbox/messages?${params.toString()}`;
      }

      const data = await this.graphFetch<GraphListResponse>(accessToken, url);
      const messages = (data.value ?? [])
        .map(normalizeGraphMessage)
        .filter((message): message is NormalizedEmailMessage => message !== null);

      return {
        messages,
        nextPageToken: data['@odata.nextLink'],
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'MicrosoftEmailProvider', method: 'listInboxMessages' },
        ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR
      );
    }
  }

  async getMessageContent(
    accessToken: string,
    providerMessageId: string
  ): Promise<NormalizedEmailContent> {
    try {
      const messageUrl =
        `${GRAPH_API_BASE}/me/messages/${encodeURIComponent(providerMessageId)}` +
        `?$select=id,body,hasAttachments`;
      const message = await this.graphFetch<GraphMessage>(
        accessToken,
        messageUrl
      );

      let bodyHtml: string | undefined;
      let bodyText: string | undefined;
      if (message.body?.contentType?.toLowerCase() === 'html') {
        bodyHtml = message.body.content;
      } else if (message.body?.content) {
        bodyText = message.body.content;
      }

      const attachments = message.hasAttachments
        ? await this.listAttachments(accessToken, providerMessageId)
        : [];

      return { bodyHtml, bodyText, attachments };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'MicrosoftEmailProvider', method: 'getMessageContent' },
        ERROR_MESSAGES.SERVER_ERRORS.PROVIDER_API_ERROR
      );
    }
  }

  async getIncrementalCursor(_accessToken: string): Promise<SyncCursor> {
    // Graph deltaLink requires /messages/delta, which cannot express "latest N".
    // Left unset until the incremental sync module.
    return {};
  }

  private async listAttachments(
    accessToken: string,
    providerMessageId: string
  ): Promise<EmailAttachment[]> {
    const url =
      `${GRAPH_API_BASE}/me/messages/${encodeURIComponent(providerMessageId)}` +
      `/attachments?$select=id,name,contentType,size,isInline,contentId`;
    const data = await this.graphFetch<{ value?: GraphAttachment[] }>(
      accessToken,
      url
    );

    return (data.value ?? [])
      .filter((attachment) => attachment.id && attachment.name)
      .map((attachment) => ({
        providerAttachmentId: attachment.id as string,
        filename: attachment.name as string,
        mimeType: attachment.contentType ?? 'application/octet-stream',
        sizeBytes: attachment.size ?? 0,
        isInline: Boolean(attachment.isInline),
        contentId: attachment.contentId,
      }));
  }

  private async graphFetch<T>(
    accessToken: string,
    url: string
  ): Promise<T> {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Prefer: 'IdType="ImmutableId"',
      },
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

export function normalizeGraphMessage(
  message: GraphMessage
): NormalizedEmailMessage | null {
  if (!message.id) {
    return null;
  }

  const conversationId = message.conversationId ?? message.id;
  const preview = message.bodyPreview ?? '';
  const bodyPreview = truncatePreview(preview) || htmlToPlainPreview(preview);

  return {
    providerMessageId: message.id,
    conversationId,
    subject: message.subject ?? '(no subject)',
    sender: mapRecipient(message.from) ?? { address: 'unknown@unknown' },
    to: (message.toRecipients ?? [])
      .map(mapRecipient)
      .filter((p): p is EmailParticipant => p !== null),
    cc: (message.ccRecipients ?? [])
      .map(mapRecipient)
      .filter((p): p is EmailParticipant => p !== null),
    bcc: (message.bccRecipients ?? [])
      .map(mapRecipient)
      .filter((p): p is EmailParticipant => p !== null),
    snippet: truncatePreview(preview),
    bodyPreview,
    receivedAt: message.receivedDateTime
      ? new Date(message.receivedDateTime)
      : new Date(),
    labelIds: [],
    folderId: message.parentFolderId,
    isRead: Boolean(message.isRead),
    starred: message.flag?.flagStatus === 'flagged',
    importance: mapImportance(message.importance),
    hasAttachments: Boolean(message.hasAttachments),
    headers: {
      messageId: message.internetMessageId,
    } satisfies EmailHeaders,
  };
}

function mapRecipient(
  recipient?: GraphRecipient
): EmailParticipant | null {
  const address = recipient?.emailAddress?.address?.trim().toLowerCase();
  if (!address) {
    return null;
  }
  const name = recipient?.emailAddress?.name?.trim();
  return name ? { name, address } : { address };
}

function mapImportance(value?: string): EmailImportance {
  switch ((value ?? '').toLowerCase()) {
    case 'high':
      return EmailImportance.HIGH;
    case 'low':
      return EmailImportance.LOW;
    default:
      return EmailImportance.NORMAL;
  }
}
