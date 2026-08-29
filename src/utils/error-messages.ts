/**
 * Centralized error messages for CAZZ Email Service.
 * Codes use CAZZ-4xxxx (client) and CAZZ-5xxxx (server).
 */
export const ERROR_MESSAGES = {
  CLIENT_ERRORS: {
    VALIDATION_ERROR: {
      code: 'CAZZ-40001',
      message: 'Validation error',
      status: 400,
    },
    JOI_VALIDATION_ERROR: {
      code: 'CAZZ-40002',
      message: 'Validation error',
      status: 400,
    },
    DUPLICATE_KEY: {
      code: 'CAZZ-40003',
      message: 'Duplicate key error',
      status: 400,
    },
    USER_NOT_FOUND: {
      code: 'CAZZ-40004',
      message: 'User not found',
      status: 404,
    },
    CONNECTED_ACCOUNT_NOT_FOUND: {
      code: 'CAZZ-40005',
      message: 'Connected account not found',
      status: 404,
    },
    SYNC_JOB_NOT_FOUND: {
      code: 'CAZZ-40006',
      message: 'Sync job not found',
      status: 404,
    },
    EMAIL_MESSAGE_NOT_FOUND: {
      code: 'CAZZ-40007',
      message: 'Email message not found',
      status: 404,
    },
    PROMPT_NOT_FOUND: {
      code: 'CAZZ-40008',
      message: 'Prompt definition not found',
      status: 404,
    },
    EMAIL_NOT_VERIFIED: {
      code: 'CAZZ-40009',
      message: 'OAuth provider email is not verified',
      status: 400,
    },
    PROVIDER_REFRESH_TOKEN_MISSING: {
      code: 'CAZZ-40010',
      message: 'Provider did not return a refresh token; consent is required',
      status: 400,
    },
    MAILBOX_NOT_FOUND: {
      code: 'CAZZ-40401',
      message: 'Connected mailbox not found',
      status: 404,
    },
    IDENTITY_LINK_REQUIRED: {
      code: 'CAZZ-40901',
      message: 'Sign in first and explicitly link this provider identity',
      status: 409,
    },
    IDENTITY_ALREADY_LINKED: {
      code: 'CAZZ-40902',
      message: 'This provider identity is linked to another user',
      status: 409,
    },
    MAILBOX_ALREADY_CONNECTED: {
      code: 'CAZZ-40903',
      message: 'This mailbox is connected to another user',
      status: 409,
    },
    SYNC_ALREADY_RUNNING: {
      code: 'CAZZ-40904',
      message: 'A sync is already running for this mailbox',
      status: 409,
    },
    THREAD_NOT_FOUND: {
      code: 'CAZZ-40402',
      message: 'Email thread not found',
      status: 404,
    },
    EMAIL_NOT_FOUND: {
      code: 'CAZZ-40403',
      message: 'Email message not found',
      status: 404,
    },
    UNAUTHORIZED: {
      code: 'CAZZ-40101',
      message: 'Unauthorized',
      status: 401,
    },
    INVALID_TOKEN: {
      code: 'CAZZ-40102',
      message: 'Authentication token is invalid or expired',
      status: 401,
    },
    INVALID_OAUTH_STATE: {
      code: 'CAZZ-40103',
      message: 'OAuth state is invalid or expired',
      status: 401,
    },
    FORBIDDEN: {
      code: 'CAZZ-40301',
      message: 'Forbidden',
      status: 403,
    },
  },
  SERVER_ERRORS: {
    INTERNAL_SERVER_ERROR: {
      code: 'CAZZ-50001',
      message: 'Internal server error',
      status: 500,
    },
    DATABASE_ERROR: {
      code: 'CAZZ-50002',
      message: 'Database operation failed',
      status: 500,
    },
    AI_PROVIDER_ERROR: {
      code: 'CAZZ-50003',
      message: 'AI provider request failed',
      status: 500,
    },
    AI_RESPONSE_INVALID: {
      code: 'CAZZ-50004',
      message: 'AI provider returned an invalid response',
      status: 500,
    },
    AI_RESPONSE_SCHEMA_NOT_FOUND: {
      code: 'CAZZ-50005',
      message: 'No response schema registered for prompt type',
      status: 500,
    },
    OAUTH_EXCHANGE_FAILED: {
      code: 'CAZZ-50006',
      message: 'OAuth code exchange failed',
      status: 500,
    },
    OAUTH_USERINFO_FAILED: {
      code: 'CAZZ-50007',
      message: 'OAuth user information request failed',
      status: 500,
    },
    TOKEN_DECRYPTION_FAILED: {
      code: 'CAZZ-50008',
      message: 'Stored provider token could not be decrypted',
      status: 500,
    },
    OAUTH_REFRESH_FAILED: {
      code: 'CAZZ-50009',
      message: 'Provider access token refresh failed',
      status: 500,
    },
    PROVIDER_API_ERROR: {
      code: 'CAZZ-50010',
      message: 'Email provider API request failed',
      status: 500,
    },
  },
} as const;

export type ErrorMessageEntry = {
  code: string;
  message: string;
  status: number;
};
