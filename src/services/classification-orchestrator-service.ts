import {
  EMAIL_CLASSIFICATION_PROMPT_ID,
  EMAIL_CLASSIFICATION_PROMPT_VERSION,
} from '../config/prompts';
import { env } from '../config/env';
import { AIProvider } from '../interfaces/ai-provider-interface';
import {
  AIClassificationOutput,
  ClassificationRequest,
  ClassificationResult,
} from '../interfaces/classification-interface';
import { PromptDefinition } from '../interfaces/prompt-interface';
import {
  ClassificationSource,
  EMAIL_CATEGORY_VALUES,
  EMAIL_IMPORTANCE_VALUES,
} from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';
import { PromptManagerService } from './prompt-manager-service';
import { ResponseValidatorService } from './response-validator-service';
import { RuleEngineService } from './rule-engine-service';

const elapsedMilliseconds = (startedAt: number): number => {
  return Math.round((performance.now() - startedAt) * 100) / 100;
};

/**
 * Coordinates deterministic classification first and invokes AI only when
 * no sufficiently confident rule matches.
 */
export class ClassificationOrchestratorService {
  static async classify(
    request: ClassificationRequest,
    provider: AIProvider,
    confidenceThreshold: number = env.ruleConfidenceThreshold
  ): Promise<ClassificationResult> {
    const startedAt = performance.now();

    try {
      const ruleMatch = RuleEngineService.evaluate({
        email: request.email,
        confidenceThreshold,
      });

      if (ruleMatch) {
        return {
          category: ruleMatch.category,
          importance: ruleMatch.importance,
          confidence: ruleMatch.confidence,
          source: ClassificationSource.RULE,
          matchedRuleId: ruleMatch.ruleId,
          processingTimeMs: elapsedMilliseconds(startedAt),
        };
      }

      const definition = PromptManagerService.get(
        request.promptId ?? EMAIL_CLASSIFICATION_PROMPT_ID,
        request.promptVersion ?? EMAIL_CLASSIFICATION_PROMPT_VERSION
      );
      const prompt = this.renderClassificationPrompt(definition, request);
      const completion = await provider.complete({
        prompt: prompt.content,
        temperature: definition.providerOverrides?.temperature ?? env.aiTemperature,
        maxOutputTokens:
          definition.providerOverrides?.maxOutputTokens ?? env.aiMaxOutputTokens,
        topP: definition.providerOverrides?.topP ?? env.aiTopP,
      });
      const output = ResponseValidatorService.parse<AIClassificationOutput>(
        definition.type,
        completion.content
      );

      return {
        category: output.category,
        importance: output.importance,
        confidence: output.confidence,
        summary: output.summary,
        source: ClassificationSource.AI,
        processingTimeMs: elapsedMilliseconds(startedAt),
        ai: {
          provider: completion.provider,
          model: completion.model,
          tokensUsed: completion.tokenUsage.total,
        },
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        {
          serviceName: 'ClassificationOrchestratorService',
          method: 'classify',
          provider: provider.name,
        },
        ERROR_MESSAGES.SERVER_ERRORS.AI_PROVIDER_ERROR
      );
    }
  }

  private static renderClassificationPrompt(
    definition: PromptDefinition,
    request: ClassificationRequest
  ) {
    const { email } = request;
    const sender = email.sender.name
      ? `${email.sender.name} <${email.sender.address}>`
      : email.sender.address;

    return PromptManagerService.render(definition, {
      categories: EMAIL_CATEGORY_VALUES.join(', '),
      importanceLevels: EMAIL_IMPORTANCE_VALUES.join(', '),
      subject: email.subject,
      sender,
      receivedAt: email.receivedAt.toISOString(),
      snippet: email.snippet,
    });
  }
}
