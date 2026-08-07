import { AIProviderName } from '../types/enums';

/**
 * Provider-neutral completion request. Provider adapters translate this shape
 * into their SDK-specific request later.
 */
export interface AICompletionRequest {
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
  topP?: number;
}

export interface AITokenUsage {
  input: number;
  output: number;
  total: number;
}

export interface AICompletionResult {
  content: string;
  provider: AIProviderName;
  model: string;
  tokenUsage: AITokenUsage;
}

/**
 * Minimal transport contract implemented by Gemini, OpenAI, Claude, Groq,
 * or Ollama adapters without leaking provider SDK types into business logic.
 */
export interface AIProvider {
  readonly name: AIProviderName;
  readonly model: string;
  complete(request: AICompletionRequest): Promise<AICompletionResult>;
}
