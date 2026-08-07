import { describe, expect, it } from 'vitest';
import { ClassifiableEmail } from '../src/interfaces/classification-interface';
import { RuleDefinition } from '../src/interfaces/rule-engine-interface';
import { RuleEngineService } from '../src/services/rule-engine-service';
import { EmailCategory, EmailImportance } from '../src/types/enums';

const createEmail = (
  overrides: Partial<ClassifiableEmail> = {}
): ClassifiableEmail => ({
  subject: 'General update',
  sender: { address: 'sender@example.com' },
  snippet: 'General message',
  headers: {},
  receivedAt: new Date('2026-08-01T10:00:00.000Z'),
  labelIds: [],
  ...overrides,
});

describe('RuleEngineService', () => {
  const categoryCases: Array<{
    category: EmailCategory;
    email: ClassifiableEmail;
  }> = [
    { category: EmailCategory.OTP, email: createEmail({ subject: 'Your OTP is 123456' }) },
    {
      category: EmailCategory.GITHUB,
      email: createEmail({ sender: { address: 'notifications@github.com' } }),
    },
    {
      category: EmailCategory.FINANCE,
      email: createEmail({ subject: 'Credit card transaction alert' }),
    },
    {
      category: EmailCategory.SHOPPING,
      email: createEmail({ subject: 'Your order shipped' }),
    },
    {
      category: EmailCategory.LINKEDIN,
      email: createEmail({ sender: { address: 'messages@linkedin.com' } }),
    },
    {
      category: EmailCategory.CALENDAR,
      email: createEmail({ subject: 'Calendar reminder for tomorrow' }),
    },
    {
      category: EmailCategory.TRAVEL,
      email: createEmail({ subject: 'Your flight itinerary' }),
    },
    {
      category: EmailCategory.BILLS,
      email: createEmail({ snippet: 'Your amount due is $50' }),
    },
    {
      category: EmailCategory.RECEIPTS,
      email: createEmail({ subject: 'Payment receipt' }),
    },
    {
      category: EmailCategory.NEWSLETTER,
      email: createEmail({
        headers: { listId: 'weekly.example.com', listUnsubscribe: 'https://example.com/unsubscribe' },
      }),
    },
    {
      category: EmailCategory.PROMOTION,
      email: createEmail({ subject: 'Limited sale offer' }),
    },
    {
      category: EmailCategory.SOCIAL,
      email: createEmail({ sender: { address: 'notify@facebookmail.com' } }),
    },
  ];

  it.each(categoryCases)('classifies $category emails', ({ category, email }) => {
    const result = RuleEngineService.evaluate({
      email,
      confidenceThreshold: 0,
    });

    expect(result?.category).toBe(category);
  });

  it('returns no result when a match is below the configured threshold', () => {
    const result = RuleEngineService.evaluate({
      email: createEmail({ subject: 'Limited sale offer' }),
      confidenceThreshold: 0.8,
    });

    expect(result).toBeUndefined();
  });

  it('selects the highest-priority rule when multiple rules match', () => {
    const rules: RuleDefinition[] = [
      {
        id: 'low-priority',
        description: 'Low priority',
        category: EmailCategory.SOCIAL,
        importance: EmailImportance.LOW,
        confidence: 0.9,
        priority: 1,
        enabled: true,
        any: [{ subjectPattern: 'update' }],
      },
      {
        id: 'high-priority',
        description: 'High priority',
        category: EmailCategory.FINANCE,
        importance: EmailImportance.HIGH,
        confidence: 0.9,
        priority: 10,
        enabled: true,
        any: [{ subjectPattern: 'update' }],
      },
    ];

    const result = RuleEngineService.evaluate(
      { email: createEmail(), confidenceThreshold: 0.8 },
      rules
    );

    expect(result?.ruleId).toBe('high-priority');
  });
});
