import {
  AuthenticationResult,
  OAuthAuthorizationStart,
} from '../interfaces/auth-interface';
import { OAuthProvider } from '../interfaces/oauth-interface';
import { OAuthIntent, Provider } from '../types/enums';
import { signSessionToken } from '../utils/jwt-utils';
import { GoogleOAuthService } from './google-oauth-service';
import { MicrosoftOAuthService } from './microsoft-oauth-service';
import { OAuthStateService } from './oauth-state-service';
import { UserService } from './user-service';

const providers: Record<Provider, OAuthProvider> = {
  [Provider.GOOGLE]: new GoogleOAuthService(),
  [Provider.MICROSOFT]: new MicrosoftOAuthService(),
};

export class AuthService {
  static getProvider(provider: Provider): OAuthProvider {
    return providers[provider];
  }

  static startAuthorization(
    provider: Provider,
    intent: OAuthIntent,
    userId?: string
  ): OAuthAuthorizationStart {
    const issuedState = OAuthStateService.issue(intent, userId);
    const authorizationUrl = this.getProvider(provider).getAuthorizationUrl(
      issuedState.state,
      intent,
      issuedState.nonce
    );
    return { ...issuedState, authorizationUrl };
  }

  static async completeLogin(
    provider: Provider,
    code: string,
    nonce: string
  ): Promise<AuthenticationResult> {
    const oauthProvider = this.getProvider(provider);
    const tokens = await oauthProvider.exchangeCode(code, OAuthIntent.LOGIN);
    const userInfo = await oauthProvider.getUserInfo(tokens, nonce);
    const user = await UserService.findOrCreateByIdentity(provider, userInfo);

    return {
      user,
      sessionToken: signSessionToken(String(user._id)),
    };
  }
}
