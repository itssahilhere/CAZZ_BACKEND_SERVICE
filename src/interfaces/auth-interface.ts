import { User } from './user-interface';
import { OAuthIntent } from '../types/enums';

export interface OAuthStatePayload {
  intent: OAuthIntent;
  nonce: string;
  userId?: string;
}

export interface IssuedOAuthState {
  state: string;
  nonce: string;
}

export interface AuthenticationResult {
  user: User;
  sessionToken: string;
}

export interface OAuthAuthorizationStart extends IssuedOAuthState {
  authorizationUrl: string;
}
