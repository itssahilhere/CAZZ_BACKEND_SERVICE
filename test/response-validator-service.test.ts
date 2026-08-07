import { describe, expect, it } from 'vitest';
import { AIClassificationOutput } from '../src/interfaces/classification-interface';
import { ResponseValidatorService } from '../src/services/response-validator-service';
import { PromptType } from '../src/types/enums';
import { BaseError } from '../src/utils/errors-utils';

describe('ResponseValidatorService', () => {
  it('parses fenced JSON and validates the registered response schema', () => {
    const output = ResponseValidatorService.parse<AIClassificationOutput>(
      PromptType.CLASSIFICATION,
      '```json\n{"category":"other","importance":"normal","summary":"Hello","confidence":0.8}\n```'
    );

    expect(output.category).toBe('other');
    expect(output.confidence).toBe(0.8);
  });

  it('rejects malformed or schema-invalid AI responses', () => {
    try {
      ResponseValidatorService.parse(
        PromptType.CLASSIFICATION,
        '{"category":"unknown"}'
      );
      expect.fail('Expected invalid AI response to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(BaseError);
      expect((error as BaseError).code).toBe('CAZZ-50004');
    }
  });

  it('rejects a prompt type without a registered response schema', () => {
    try {
      ResponseValidatorService.parse(PromptType.SUMMARY, '{}');
      expect.fail('Expected missing response schema to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(BaseError);
      expect((error as BaseError).code).toBe('CAZZ-50005');
    }
  });
});
