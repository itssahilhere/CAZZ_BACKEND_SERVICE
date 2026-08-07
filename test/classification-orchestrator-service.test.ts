import { describe, expect, it, vi } from 'vitest';
import { AIProvider } from '../src/interfaces/ai-provider-interface';
import { ClassifiableEmail } from '../src/interfaces/classification-interface';
import { ClassificationOrchestratorService } from '../src/services/classification-orchestrator-service';
import { AIProviderName, ClassificationSource, EmailCategory } from '../src/types/enums';

const createEmail = (
  overrides: Partial<ClassifiableEmail> = {}
): ClassifiableEmail => ({
  subject: 'General project update',
  sender: { address: 'sender@example.com' },
  snippet: 'A project message without deterministic signals',
  headers: {},
  receivedAt: new Date('2026-08-01T10:00:00.000Z'),
  labelIds: [],
  ...overrides,
});

const createProvider = (): AIProvider => ({
  name: AIProviderName.GEMINI,
  model: 'test-model',
  complete: vi.fn().mockResolvedValue({
    content:
      '{"category":"other","importance":"normal","summary":"Project update","confidence":0.76}',
    provider: AIProviderName.GEMINI,
    model: 'test-model',
    tokenUsage: { input: 20, output: 10, total: 30 },
  }),
});

describe('ClassificationOrchestratorService', () => {
  it('skips AI when a confident rule matches', async () => {
    const provider = createProvider();
    const result = await ClassificationOrchestratorService.classify(
      { email: createEmail({ subject: 'Your OTP is 123456' }) },
      provider,
      0.8
    );

    expect(result.source).toBe(ClassificationSource.RULE);
    expect(result.category).toBe(EmailCategory.OTP);
    expect(provider.complete).not.toHaveBeenCalled();
  });

  it('uses AI when no rule clears the threshold', async () => {
    const provider = createProvider();
    const result = await ClassificationOrchestratorService.classify(
      { email: createEmail() },
      provider,
      0.8
    );

    expect(result.source).toBe(ClassificationSource.AI);
    expect(result.category).toBe(EmailCategory.OTHER);
    expect(result.summary).toBe('Project update');
    expect(result.ai).toEqual({
      provider: AIProviderName.GEMINI,
      model: 'test-model',
      tokensUsed: 30,
    });
    expect(provider.complete).toHaveBeenCalledOnce();
    expect(provider.complete).toHaveBeenCalledWith(
      expect.objectContaining({
        temperature: 0,
        maxOutputTokens: 500,
        topP: 1,
      })
    );
  });
});
