/**
 * Provider-independent attachment metadata.
 * Binary content is intentionally excluded from the synchronization foundation.
 */
export interface EmailAttachment {
  providerAttachmentId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  isInline: boolean;
  contentId?: string;
}
