import { EmailParticipant } from './email-message-interface';

/**
 * Provider-independent thread projection derived from grouped email messages.
 * Threads remain a read model until persistence is justified by query needs.
 */
export interface EmailThread {
  conversationId: string;
  subject: string;
  participants: EmailParticipant[];
  messageCount: number;
  lastMessageAt: Date;
}
