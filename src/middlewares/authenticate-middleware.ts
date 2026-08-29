import { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME } from '../utils/cookie-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { throwError } from '../utils/errors-utils';
import { verifySessionToken } from '../utils/jwt-utils';

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw throwError(ERROR_MESSAGES.CLIENT_ERRORS.UNAUTHORIZED);
    }

    req.userId = verifySessionToken(token).userId;
    next();
  } catch (error) {
    next(error);
  }
};
