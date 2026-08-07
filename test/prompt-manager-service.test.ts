import { describe, expect, it } from 'vitest';
import {
  EMAIL_CLASSIFICATION_PROMPT_ID,
  EMAIL_CLASSIFICATION_PROMPT_VERSION,
} from '../src/config/prompts';
import { PromptManagerService } from '../src/services/prompt-manager-service';

const variables = {
  categories: 'otp, other',
  importanceLevels: 'high, normal, low',
  subject: 'Hello',
  sender: 'sender@example.com',
  receivedAt: '2026-08-01T10:00:00.000Z',
  snippet: 'A short message',
};

describe('PromptManagerService', () => {
  it('retrieves and renders a versioned prompt', () => {
    const definition = PromptManagerService.get(
      EMAIL_CLASSIFICATION_PROMPT_ID,
      EMAIL_CLASSIFICATION_PROMPT_VERSION
    );
    const rendered = PromptManagerService.render(definition, variables);

    expect(rendered.content).toContain('Subject: Hello');
    expect(rendered.content).not.toContain('{{subject}}');
    expect(rendered.content).toContain(definition.exampleResponse);
    expect(rendered.version).toBe(EMAIL_CLASSIFICATION_PROMPT_VERSION);
  });

  it('reports all missing declared variables', () => {
    const definition = PromptManagerService.get(EMAIL_CLASSIFICATION_PROMPT_ID);
    const {
      subject: _subject,
      sender: _sender,
      ...incompleteVariables
    } = variables;

    expect(() => PromptManagerService.render(definition, incompleteVariables)).toThrow(
      'Missing prompt variables: subject, sender'
    );
  });
});
