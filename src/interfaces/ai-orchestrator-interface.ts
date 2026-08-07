import {
  ClassificationRequest,
  ClassificationResult,
} from './classification-interface';
import { AIProvider } from './ai-provider-interface';

/**
 * Business-facing classification boundary. Callers do not need to know
 * whether deterministic rules or an AI provider produced the result.
 */
export interface AIOrchestrator {
  classify(
    request: ClassificationRequest,
    provider: AIProvider,
    confidenceThreshold?: number
  ): Promise<ClassificationResult>;
}
