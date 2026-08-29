import { randomBytes, timingSafeEqual } from 'crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env';
import {
  IssuedOAuthState,
  OAuthStatePayload,
} from '../interfaces/auth-interface';
import { OAuthIntent } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { throwError } from '../utils/errors-utils';

const STATE_ISSUER = 'cazz-oauth-state';
const STATE_AUDIENCE = 'cazz-oauth';

export class OAuthStateService {
  static issue(intent: OAuthIntent, userId?: string): IssuedOAuthState {
    if (intent === OAuthIntent.CONNECT && !userId) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.INVALID_OAUTH_STATE);
    }

    const nonce = randomBytes(24).toString('hex');
    const state = jwt.sign({ intent, nonce, userId }, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '10m',
      issuer: STATE_ISSUER,
      audience: STATE_AUDIENCE,
    });

    return { state, nonce };
  }

  static verify(
    suppliedState: string,
    cookieState: string,
    expectedIntent: OAuthIntent
  ): OAuthStatePayload {
    try {
      const supplied = Buffer.from(suppliedState);
      const cookie = Buffer.from(cookieState);
      if (
        supplied.length !== cookie.length ||
        !timingSafeEqual(supplied, cookie)
      ) {
        throw new Error('OAuth state does not match its cookie');
      }

      const payload = jwt.verify(suppliedState, env.jwtSecret, {
        algorithms: ['HS256'],
        issuer: STATE_ISSUER,
        audience: STATE_AUDIENCE,
      }) as JwtPayload;

      if (
        payload.intent !== expectedIntent ||
        typeof payload.nonce !== 'string' ||
        (expectedIntent === OAuthIntent.CONNECT &&
          typeof payload.userId !== 'string')
      ) {
        throw new Error('OAuth state claims are invalid');
      }

      return {
        intent: payload.intent,
        nonce: payload.nonce,
        userId: payload.userId,
      };
    } catch {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.INVALID_OAUTH_STATE);
    }
  }
}
