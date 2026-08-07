import { PromptDefinition } from '../interfaces/prompt-interface';
import { PromptType } from '../types/enums';

export const EMAIL_CLASSIFICATION_PROMPT_ID = 'email-classification';
export const EMAIL_CLASSIFICATION_PROMPT_VERSION = 1;

/**
 * Prompts are versioned data so wording can evolve without changing services.
 */
export const PROMPT_DEFINITIONS: readonly PromptDefinition[] = [
  {
    id: EMAIL_CLASSIFICATION_PROMPT_ID,
    type: PromptType.CLASSIFICATION,
    version: EMAIL_CLASSIFICATION_PROMPT_VERSION,
    description: 'Classify an email and generate a concise summary',
    variables: [
      'categories',
      'importanceLevels',
      'subject',
      'sender',
      'receivedAt',
      'snippet',
    ],
    exampleResponse:
      '{"category":"receipts","importance":"normal","summary":"Order #1234 confirmed","confidence":0.92}',
    providerOverrides: {
      temperature: 0,
      maxOutputTokens: 500,
    },
    template: `Classify the following email.

Return JSON only with these fields:
- category: one of {{categories}}
- importance: one of {{importanceLevels}}
- summary: a concise summary no longer than 500 characters
- confidence: a number from 0 to 1

Subject: {{subject}}
Sender: {{sender}}
Received at: {{receivedAt}}
Snippet: {{snippet}}

Example response:
{{exampleResponse}}`,
  },
];
