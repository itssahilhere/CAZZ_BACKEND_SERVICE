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
    UNAUTHORIZED: {
      code: 'CAZZ-40101',
      message: 'Unauthorized',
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
  },
} as const;

export type ErrorMessageEntry = {
  code: string;
  message: string;
  status: number;
};
