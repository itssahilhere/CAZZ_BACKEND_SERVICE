import { MICROSOFT_OAUTH_CONFIG } from '../config/oauth-config';
import {
  OAuthProvider,
  OAuthTokens,
  OAuthUserInfo,
} from '../interfaces/oauth-interface';
import { OAuthIntent, Provider } from '../types/enums';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ErrorHandler } from '../utils/error-handler';

interface MicrosoftTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  id_token?: string;
  scope?: string;
}

interface MicrosoftUserInfoResponse {
  id: string;
  displayName: string;
  mail?: string;
  userPrincipalName: string;
}

interface MicrosoftIdTokenClaims {
  aud?: string;
  exp?: number;
  nonce?: string;
  tid?: string;
}

const decodeIdTokenClaims = (idToken?: string): MicrosoftIdTokenClaims => {
  if (!idToken) {
    return {};
  }
  try {
    const encodedPayload = idToken.split('.')[1];
    return encodedPayload
      ? (JSON.parse(Buffer.from(encodedPayload, 'base64url').toString()) as MicrosoftIdTokenClaims)
      : {};
  } catch {
    return {};
  }
};

export class MicrosoftOAuthService implements OAuthProvider {
  readonly provider = Provider.MICROSOFT;

  getAuthorizationUrl(
    state: string,
    intent: OAuthIntent,
    nonce: string
  ): string {
    const redirectUri =
      intent === OAuthIntent.CONNECT
        ? MICROSOFT_OAUTH_CONFIG.mailboxRedirectUri
        : MICROSOFT_OAUTH_CONFIG.loginRedirectUri;
    const scopes =
      intent === OAuthIntent.CONNECT
        ? MICROSOFT_OAUTH_CONFIG.mailboxScopes
        : MICROSOFT_OAUTH_CONFIG.loginScopes;
    const params = new URLSearchParams({
      client_id: MICROSOFT_OAUTH_CONFIG.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      response_mode: 'query',
      scope: scopes.join(' '),
      state,
      nonce,
      prompt: intent === OAuthIntent.CONNECT ? 'consent' : 'select_account',
    });

    return `${MICROSOFT_OAUTH_CONFIG.authorizationUrl}?${params.toString()}`;
  }

  async exchangeCode(
    code: string,
    intent: OAuthIntent
  ): Promise<OAuthTokens> {
    try {
      const response = await fetch(MICROSOFT_OAUTH_CONFIG.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: MICROSOFT_OAUTH_CONFIG.clientId,
          client_secret: MICROSOFT_OAUTH_CONFIG.clientSecret,
          redirect_uri:
            intent === OAuthIntent.CONNECT
              ? MICROSOFT_OAUTH_CONFIG.mailboxRedirectUri
              : MICROSOFT_OAUTH_CONFIG.loginRedirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!response.ok) {
        throw new Error(`Microsoft token endpoint returned ${response.status}`);
      }

      const data = (await response.json()) as MicrosoftTokenResponse;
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
        { serviceName: 'MicrosoftOAuthService', method: 'exchangeCode' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_EXCHANGE_FAILED
      );
    }
  }

  async getUserInfo(
    tokens: OAuthTokens,
    expectedNonce?: string
  ): Promise<OAuthUserInfo> {
    try {
      const response = await fetch(MICROSOFT_OAUTH_CONFIG.userInfoUrl, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) {
        throw new Error(`Microsoft Graph returned ${response.status}`);
      }

      const data = (await response.json()) as MicrosoftUserInfoResponse;
      const claims = decodeIdTokenClaims(tokens.idToken);
      const claimsAreInvalid =
        !claims.tid ||
        claims.aud !== MICROSOFT_OAUTH_CONFIG.clientId ||
        !claims.exp ||
        claims.exp <= Math.floor(Date.now() / 1000) ||
        (expectedNonce && claims.nonce !== expectedNonce);
      if (claimsAreInvalid) {
        throw new Error('Microsoft ID token claims are invalid');
      }

      return {
        providerUserId: data.id,
        providerTenantId: claims.tid,
        email: data.mail ?? data.userPrincipalName,
        name: data.displayName,
        emailVerified: true,
      };
    } catch (error) {
      ErrorHandler.handleServiceError(
        error,
        { serviceName: 'MicrosoftOAuthService', method: 'getUserInfo' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_USERINFO_FAILED
      );
    }
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    try {
      const response = await fetch(MICROSOFT_OAUTH_CONFIG.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: MICROSOFT_OAUTH_CONFIG.clientId,
          client_secret: MICROSOFT_OAUTH_CONFIG.clientSecret,
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
          scope: MICROSOFT_OAUTH_CONFIG.mailboxScopes.join(' '),
        }),
      });

      if (!response.ok) {
        throw new Error(`Microsoft token refresh returned ${response.status}`);
      }

      const data = (await response.json()) as MicrosoftTokenResponse;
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
        { serviceName: 'MicrosoftOAuthService', method: 'refreshAccessToken' },
        ERROR_MESSAGES.SERVER_ERRORS.OAUTH_REFRESH_FAILED
      );
    }
  }
}
