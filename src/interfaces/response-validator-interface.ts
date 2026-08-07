import { PromptType } from '../types/enums';

/**
 * Provider-independent boundary for parsing and validating AI output.
 */
export interface ResponseValidator {
  parse<T>(type: PromptType, rawResponse: string): T;
}
