import { env } from './env';

export const GOOGLE_OAUTH_CONFIG = {
  authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  userInfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
  clientId: env.googleClientId,
  clientSecret: env.googleClientSecret,
  loginRedirectUri: env.googleRedirectUri,
  mailboxRedirectUri: env.googleMailboxRedirectUri,
  loginScopes: ['openid', 'email', 'profile'],
  mailboxScopes: [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/gmail.readonly',
  ],
} as const;

const microsoftBaseUrl = `https://login.microsoftonline.com/${env.microsoftTenantId}/oauth2/v2.0`;

export const MICROSOFT_OAUTH_CONFIG = {
  authorizationUrl: `${microsoftBaseUrl}/authorize`,
  tokenUrl: `${microsoftBaseUrl}/token`,
  userInfoUrl:
    'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName',
  clientId: env.microsoftClientId,
  clientSecret: env.microsoftClientSecret,
  loginRedirectUri: env.microsoftRedirectUri,
  mailboxRedirectUri: env.microsoftMailboxRedirectUri,
  loginScopes: ['openid', 'email', 'profile', 'User.Read'],
  mailboxScopes: [
    'openid',
    'email',
    'profile',
    'offline_access',
    'User.Read',
    'Mail.Read',
  ],
} as const;
