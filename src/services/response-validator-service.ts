import { PromptType } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { throwError } from '../utils/errors-utils';
import { AI_RESPONSE_SCHEMAS } from '../validations/ai-response-validation';

const stripMarkdownFence = (response: string): string => {
  return response
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
};

/**
 * Parses provider output and validates it against its prompt type.
 */
export class ResponseValidatorService {
  static parse<T>(type: PromptType, rawResponse: string): T {
    const schema = AI_RESPONSE_SCHEMAS[type];
    if (!schema) {
      throw throwError(ERROR_MESSAGES.SERVER_ERRORS.AI_RESPONSE_SCHEMA_NOT_FOUND);
    }

    try {
      const parsed: unknown = JSON.parse(stripMarkdownFence(rawResponse));
      const validation = schema.validate(parsed, {
        abortEarly: false,
        convert: false,
      });

      if (validation.error) {
        throw validation.error;
      }

      return validation.value as T;
    } catch {
      throw throwError(ERROR_MESSAGES.SERVER_ERRORS.AI_RESPONSE_INVALID);
    }
  }
}
