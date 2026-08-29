import { CookieOptions, Response } from 'express';
import { env, isProduction } from '../config/env';

export const AUTH_COOKIE_NAME = 'cazz_token';
export const OAUTH_STATE_COOKIE_NAME = 'cazz_oauth_state';

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
};

export const setAuthCookie = (res: Response, token: string): void => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...baseCookieOptions,
    path: '/',
    maxAge: env.jwtExpiresInSeconds * 1000,
  });
};

export const clearAuthCookie = (res: Response): void => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    ...baseCookieOptions,
    path: '/',
  });
};

export const setOAuthStateCookie = (res: Response, state: string): void => {
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    ...baseCookieOptions,
    path: '/api/v1',
    maxAge: 10 * 60 * 1000,
  });
};

export const clearOAuthStateCookie = (res: Response): void => {
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    ...baseCookieOptions,
    path: '/api/v1',
  });
};
