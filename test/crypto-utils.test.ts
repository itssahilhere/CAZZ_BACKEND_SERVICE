import { describe, expect, it } from 'vitest';
import { decryptToken, encryptToken } from '../src/utils/crypto-utils';
import { BaseError } from '../src/utils/errors-utils';

const TEST_KEY =
  'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

describe('crypto-utils', () => {
  it('round-trips token material using AES-256-GCM', () => {
    const encrypted = encryptToken('provider-refresh-token', TEST_KEY);

    expect(encrypted).not.toContain('provider-refresh-token');
    expect(decryptToken(encrypted, TEST_KEY)).toBe('provider-refresh-token');
  });

  it('rejects tampered ciphertext', () => {
    const encrypted = encryptToken('provider-refresh-token', TEST_KEY);
    const lastCharacter = encrypted.at(-1);
    const tampered = `${encrypted.slice(0, -1)}${lastCharacter === '0' ? '1' : '0'}`;

    try {
      decryptToken(tampered, TEST_KEY);
      expect.fail('Expected tampered ciphertext to be rejected');
    } catch (error) {
      expect(error).toBeInstanceOf(BaseError);
      expect((error as BaseError).code).toBe('CAZZ-50008');
    }
  });
});
