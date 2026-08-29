import { afterEach, describe, expect, it, vi } from 'vitest';
import { OAuthStateService } from '../src/services/oauth-state-service';
import { OAuthIntent } from '../src/types/enums';
import { BaseError } from '../src/utils/errors-utils';

afterEach(() => {
  vi.useRealTimers();
});

describe('OAuthStateService', () => {
  it('issues and verifies login state', () => {
    const issued = OAuthStateService.issue(OAuthIntent.LOGIN);
    const payload = OAuthStateService.verify(
      issued.state,
      issued.state,
      OAuthIntent.LOGIN
    );

    expect(payload.nonce).toBe(issued.nonce);
    expect(payload.intent).toBe(OAuthIntent.LOGIN);
  });

  it('binds mailbox state to the authenticated user', () => {
    const issued = OAuthStateService.issue(OAuthIntent.CONNECT, 'user-123');
    const payload = OAuthStateService.verify(
      issued.state,
      issued.state,
      OAuthIntent.CONNECT
    );

    expect(payload.userId).toBe('user-123');
  });

  it('rejects a state that does not match its cookie', () => {
    const first = OAuthStateService.issue(OAuthIntent.LOGIN);
    const second = OAuthStateService.issue(OAuthIntent.LOGIN);

    expect(() =>
      OAuthStateService.verify(
        first.state,
        second.state,
        OAuthIntent.LOGIN
      )
    ).toThrow(BaseError);
  });

  it('rejects expired state', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-07T10:00:00.000Z'));
    const issued = OAuthStateService.issue(OAuthIntent.LOGIN);
    vi.advanceTimersByTime(11 * 60 * 1000);

    expect(() =>
      OAuthStateService.verify(
        issued.state,
        issued.state,
        OAuthIntent.LOGIN
      )
    ).toThrow(BaseError);
  });
});
