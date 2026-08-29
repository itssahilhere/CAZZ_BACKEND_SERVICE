import { GOOGLE_OAUTH_CONFIG } from '../config/oauth-config';
import {
  OAuthProvider,
  OAuthTokens,
  OAuthUserInfo,
} from '../interfaces/oauth-interface';
import { OAuthIntent, Provider } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  id_token?: string;
  scope?: string;
}

interface GoogleUserInfoResponse {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture?: string;
}

export class GoogleOAuthService implements OAuthProvider {
  readonly provider = Provider.GOOGLE;

  getAuthorizationUrl(
    state: string,
    intent: OAuthIntent,
    nonce: string
  ): string {
    const isMailboxConnection = intent === OAuthIntent.CONNECT;
    const redirectUri = isMailboxConnection
      ? GOOGLE_OAUTH_CONFIG.mailboxRedirectUri
      : GOOGLE_OAUTH_CONFIG.loginRedirectUri;
    const params = new URLSearchParams({
      client_id: GOOGLE_OAUTH_CONFIG.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: (
        isMailboxConnection
          ? GOOGLE_OAUTH_CONFIG.mailboxScopes
          : GOOGLE_OAUTH_CONFIG.loginScopes
      ).join(' '),
      state,
      nonce,
      include_granted_scopes: 'true',
    });

    if (isMailboxConnection) {
      params.set('access_type', 'offline');
      params.set('prompt', 'consent');
    }

    return `${GOOGLE_OAUTH_CONFIG.authorizationUrl}?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    intent: OAuthIntent
  ): Promise<OAuthTokens> {
    try {
      const response = await fetch(GOOGLE_OAUTH_CONFIG.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: GOOGLE_OAUTH_CONFIG.clientId,
          client_secret: GOOGLE_OAUTH_CONFIG.clientSecret,
          redirect_uri:
            intent === OAuthIntent.CONNECT
              ? GOOGLE_OAUTH_CONFIG.mailboxRedirectUri
              : GOOGLE_OAUTH_CONFIG.loginRedirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!response.ok) {
        throw new Error(`Google token endpoint returned ${response.status}`);
      }

      const data = (await response.json()) as GoogleTokenResponse;
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        idToken: data.id_token,
        expiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : undefined,
        scopes: data.scope?.split(' ') ?? [],
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleOAuthService', method: 'exchangeCode' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_EXCHANGE_FAILED
      );
    }
  }

  async getUserInfo(
    tokens: OAuthTokens,
    _expectedNonce?: string
  ): Promise<OAuthUserInfo> {
    try {
      const response = await fetch(GOOGLE_OAUTH_CONFIG.userInfoUrl, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) {
        throw new Error(`Google userinfo endpoint returned ${response.status}`);
      }

      const data = (await response.json()) as GoogleUserInfoResponse;
      return {
        providerUserId: data.sub,
        email: data.email,
        name: data.name,
        picture: data.picture,
        emailVerified: data.email_verified,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleOAuthService', method: 'getUserInfo' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_USERINFO_FAILED
      );
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    try {
      const response = await fetch(GOOGLE_OAUTH_CONFIG.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: GOOGLE_OAUTH_CONFIG.clientId,
          client_secret: GOOGLE_OAUTH_CONFIG.clientSecret,
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        throw new Error(`Google token refresh returned ${response.status}`);
      }

      const data = (await response.json()) as GoogleTokenResponse;
      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? refreshToken,
        idToken: data.id_token,
        expiresAt: data.expires_in
          ? new Date(Date.now() + data.expires_in * 1000)
          : undefined,
        scopes: data.scope?.split(' ') ?? [],
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'GoogleOAuthService', method: 'refreshAccessToken' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_REFRESH_FAILED
      );
    }
  }
}
