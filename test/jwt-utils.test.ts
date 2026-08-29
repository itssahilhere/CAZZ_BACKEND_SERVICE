import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaseError } from '../src/utils/errors-utils';
import {
  signSessionToken,
  verifySessionToken,
} from '../src/utils/jwt-utils';

afterEach(() => {
  vi.useRealTimers();
});

describe('jwt-utils', () => {
  it('signs and verifies a session token', () => {
    const token = signSessionToken('user-123', '1h');
    const payload = verifySessionToken(token);

    expect(payload.userId).toBe('user-123');
    expect(payload.expiresAt).toBeGreaterThan(payload.issuedAt);
  });

  it('rejects a tampered token', () => {
    const token = signSessionToken('user-123', '1h');
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;

    expect(() => verifySessionToken(tampered)).toThrow(BaseError);
  });

  it('rejects an expired token', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-07T10:00:00.000Z'));
    const token = signSessionToken('user-123', '1s');
    vi.advanceTimersByTime(2000);

    expect(() => verifySessionToken(token)).toThrow(BaseError);
  });
});
