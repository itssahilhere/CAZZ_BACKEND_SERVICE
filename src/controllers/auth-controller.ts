import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { UserResponseDto } from '../dtos/user-dto';
import { AuthService } from '../services/auth-service';
import { ConnectedAccountService } from '../services/connected-account-service';
import { OAuthStateService } from '../services/oauth-state-service';
import { UserService } from '../services/user-service';
import { OAuthIntent, Provider } from '../types/enums';
import {
  clearAuthCookie,
  clearOAuthStateCookie,
  OAUTH_STATE_COOKIE_NAME,
  setAuthCookie,
  setOAuthStateCookie,
} from '../utils/cookie-utils';
import { INFO_MESSAGES } from '../constants/info-messages';
import { toDto } from '../utils/dto-mapper';
import { ResponseUtil } from '../utils/response-utils';

export class AuthController {
  static startGoogle = AuthController.startLogin(Provider.GOOGLE);
  static startMicrosoft = AuthController.startLogin(Provider.MICROSOFT);
  static googleCallback = AuthController.completeLogin(Provider.GOOGLE);
  static microsoftCallback = AuthController.completeLogin(Provider.MICROSOFT);

  static async me(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.userId as string;
      const [user, mailboxCount] = await Promise.all([
        UserService.getById(userId),
        ConnectedAccountService.count(userId),
      ]);
      res.json(
        ResponseUtil.success(INFO_MESSAGES.USER.FETCHED, {
          user: toDto(UserResponseDto, user),
          mailboxCount,
        })
      );
    } catch (error) {
      next(error);
    }
  }

  static logout(_req: Request, res: Response): void {
    clearAuthCookie(res);
    res.json(ResponseUtil.success(INFO_MESSAGES.AUTH.LOGOUT_SUCCESS, null));
  }

  private static startLogin(provider: Provider) {
    return (_req: Request, res: Response, next: NextFunction): void => {
      try {
        const start = AuthService.startAuthorization(
          provider,
          OAuthIntent.LOGIN
        );
        setOAuthStateCookie(res, start.state);
        res.redirect(start.authorizationUrl);
      } catch (error) {
        next(error);
      }
    };
  }

  private static completeLogin(provider: Provider) {
    return async (
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> => {
      try {
        const { code, state } = req.query as { code: string; state: string };
        const cookieState = req.cookies?.[OAUTH_STATE_COOKIE_NAME] as
          | string
          | undefined;
        const statePayload = OAuthStateService.verify(
          state,
          cookieState ?? '',
          OAuthIntent.LOGIN
        );
        clearOAuthStateCookie(res);

        const result = await AuthService.completeLogin(
          provider,
          code,
          statePayload.nonce
        );
        setAuthCookie(res, result.sessionToken);
        res.redirect(`${env.frontendOrigin}/auth/callback?success=true`);
      } catch (error) {
        clearOAuthStateCookie(res);
        next(error);
      }
    };
  }
}
