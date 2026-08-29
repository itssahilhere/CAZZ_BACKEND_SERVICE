import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { ERROR_MESSAGES } from './error-messages';
import { throwError } from './errors-utils';

export interface SessionTokenPayload {
  userId: string;
  issuedAt: number;
  expiresAt: number;
}

/**
 * Signs the MVP application session token without exposing JWT library types.
 */
export const signSessionToken = (
  userId: string,
  expiresIn: SignOptions['expiresIn'] = env.jwtExpiresIn as SignOptions['expiresIn']
): string => {
  return jwt.sign({}, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn,
    subject: userId,
  });
};

/**
 * Verifies token signature, algorithm, expiry, and required subject.
 */
export const verifySessionToken = (token: string): SessionTokenPayload => {
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
    }) as JwtPayload;

    if (!payload.sub || !payload.iat || !payload.exp) {
      throw new Error('Required JWT claims are missing');
    }

    return {
      userId: payload.sub,
      issuedAt: payload.iat,
      expiresAt: payload.exp,
    };
  } catch {
    throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.INVALID_TOKEN);
  }
};
