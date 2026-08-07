import { EmailMessage } from './email-message-interface';
import {
  AIProviderName,
  ClassificationSource,
  EmailCategory,
  EmailImportance,
} from '../types/enums';

/**
 * Minimal provider-independent email data required by rules and AI.
 */
export type ClassifiableEmail = Pick<
  EmailMessage,
  'subject' | 'sender' | 'snippet' | 'headers' | 'receivedAt' | 'labelIds'
>;

export interface ClassificationRequest {
  email: ClassifiableEmail;
  promptId?: string;
  promptVersion?: number;
}

/**
 * Provider-neutral shape expected from an AI classification prompt.
 */
export interface AIClassificationOutput {
  category: EmailCategory;
  importance: EmailImportance;
  summary: string;
  confidence: number;
}

export interface ClassificationAiMetadata {
  provider: AIProviderName;
  model: string;
  tokensUsed: number;
}

/**
 * Common result returned by either the deterministic or AI path.
 */
export interface ClassificationResult {
  category: EmailCategory;
  importance: EmailImportance;
  confidence: number;
  summary?: string;
  source: ClassificationSource;
  matchedRuleId?: string;
  processingTimeMs: number;
  ai?: ClassificationAiMetadata;
}
