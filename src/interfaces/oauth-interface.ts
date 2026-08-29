import { OAuthIntent, Provider } from '../types/enums';

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt?: Date;
  scopes: string[];
}

export interface OAuthUserInfo {
  providerUserId: string;
  providerTenantId?: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
}

/**
 * Provider-neutral OAuth boundary used by auth and mailbox services.
 */
export interface OAuthProvider {
  readonly provider: Provider;
  getAuthorizationUrl(state: string, intent: OAuthIntent, nonce: string): string;
  exchangeCode(code: string, intent: OAuthIntent): Promise<OAuthTokens>;
  getUserInfo(tokens: OAuthTokens, expectedNonce?: string): Promise<OAuthUserInfo>;
  refreshAccessToken(refreshToken: string): Promise<OAuthTokens>;
}
