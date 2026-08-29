import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { INFO_MESSAGES } from '../constants/info-messages';
import { ConnectedAccountResponseDto } from '../dtos/connected-account-dto';
import { AuthService } from '../services/auth-service';
import { ConnectedAccountService } from '../services/connected-account-service';
import { OAuthStateService } from '../services/oauth-state-service';
import { OAuthIntent, Provider } from '../types/enums';
import {
  clearOAuthStateCookie,
  OAUTH_STATE_COOKIE_NAME,
  setOAuthStateCookie,
} from '../utils/cookie-utils';
import { toDtoList } from '../utils/dto-mapper';
import { ResponseUtil } from '../utils/response-utils';

export class MailboxController {
  static startGoogle = MailboxController.startConnection(Provider.GOOGLE);
  static startMicrosoft = MailboxController.startConnection(Provider.MICROSOFT);
  static googleCallback = MailboxController.completeConnection(Provider.GOOGLE);
  static microsoftCallback = MailboxController.completeConnection(
    Provider.MICROSOFT
  );

  static async list(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const accounts = await ConnectedAccountService.list(req.userId as string);
      res.json(
        ResponseUtil.success(
          INFO_MESSAGES.CONNECTED_ACCOUNT.FETCHED,
          toDtoList(ConnectedAccountResponseDto, accounts)
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async disconnect(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await ConnectedAccountService.disconnect(
        req.userId as string,
        String(req.params.mailboxId)
      );
      res.json(
        ResponseUtil.success(
          INFO_MESSAGES.CONNECTED_ACCOUNT.DISCONNECTED,
          null
        )
      );
    } catch (error) {
      next(error);
    }
  }

  private static startConnection(provider: Provider) {
    return (req: Request, res: Response, next: NextFunction): void => {
      try {
        const start = AuthService.startAuthorization(
          provider,
          OAuthIntent.CONNECT,
          req.userId
        );
        setOAuthStateCookie(res, start.state);
        res.redirect(start.authorizationUrl);
      } catch (error) {
        next(error);
      }
    };
  }

  private static completeConnection(provider: Provider) {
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
          OAuthIntent.CONNECT
        );
        clearOAuthStateCookie(res);

        const account = await ConnectedAccountService.connect(
          statePayload.userId as string,
          provider,
          code,
          statePayload.nonce
        );
        const providerName = encodeURIComponent(provider);
        const mailboxId = encodeURIComponent(String(account._id));
        res.redirect(
          `${env.frontendOrigin}/mailboxes?connected=${providerName}&mailboxId=${mailboxId}`
        );
      } catch (error) {
        clearOAuthStateCookie(res);
        next(error);
      }
    };
  }
}
