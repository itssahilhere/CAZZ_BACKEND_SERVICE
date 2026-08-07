import { PROMPT_DEFINITIONS } from '../config/prompts';
import {
  PromptDefinition,
  PromptVariables,
  RenderedPrompt,
} from '../interfaces/prompt-interface';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { throwError, throwJoiValidationError } from '../utils/errors-utils';

const TEMPLATE_VARIABLE_PATTERN = /\{\{([a-zA-Z0-9_]+)\}\}/g;

/**
 * In-memory versioned prompt registry and renderer.
 */
export class PromptManagerService {
  static get(
    id: string,
    version?: number,
    definitions: readonly PromptDefinition[] = PROMPT_DEFINITIONS
  ): PromptDefinition {
    const candidates = definitions
      .filter((definition) => definition.id === id)
      .sort((left, right) => right.version - left.version);
    const definition = version
      ? candidates.find((candidate) => candidate.version === version)
      : candidates[0];

    if (!definition) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.PROMPT_NOT_FOUND);
    }

    return definition;
  }

  static render(
    definition: PromptDefinition,
    variables: PromptVariables
  ): RenderedPrompt {
    const missingVariables = definition.variables.filter(
      (variableName) => variables[variableName] === undefined
    );
    if (missingVariables.length > 0) {
      throw throwJoiValidationError(
        `Missing prompt variables: ${missingVariables.join(', ')}`
      );
    }

    const renderVariables: PromptVariables = {
      ...variables,
      exampleResponse: definition.exampleResponse,
    };
    const content = definition.template.replace(
      TEMPLATE_VARIABLE_PATTERN,
      (_placeholder, variableName: string) => {
        const value = renderVariables[variableName];
        if (value === undefined) {
          throw throwJoiValidationError(`Missing prompt variable: ${variableName}`);
        }
        return String(value);
      }
    );

    return {
      id: definition.id,
      version: definition.version,
      content,
    };
  }
}
