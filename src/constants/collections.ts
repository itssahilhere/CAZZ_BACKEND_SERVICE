/**
 * MongoDB collection names.
 * Use snake_case. Always reference these constants instead of hardcoding strings.
 */
export const COLLECTIONS = {
  USER: 'user',
  CONNECTED_ACCOUNT: 'connected_account',
  SYNC_JOB: 'sync_job',
  EMAIL_MESSAGE: 'email_message',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
