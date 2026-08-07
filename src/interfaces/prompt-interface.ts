import { PromptType } from '../types/enums';

export type PromptVariables = Record<string, string | number | boolean>;

export interface PromptProviderOverrides {
  temperature?: number;
  maxOutputTokens?: number;
  topP?: number;
}

/**
 * Versioned prompt definition stored independently from orchestration logic.
 */
export interface PromptDefinition {
  id: string;
  type: PromptType;
  version: number;
  description: string;
  template: string;
  variables: readonly string[];
  exampleResponse: string;
  providerOverrides?: PromptProviderOverrides;
}

export interface RenderedPrompt {
  id: string;
  version: number;
  content: string;
}

export interface PromptManager {
  get(id: string, version?: number): PromptDefinition;
  render(definition: PromptDefinition, variables: PromptVariables): RenderedPrompt;
}
