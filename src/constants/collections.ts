/**
 * MongoDB collection names.
 * Use snake_case. Always reference these constants instead of hardcoding strings.
 */
export const COLLECTIONS = {
  USER: 'user',
  USER_IDENTITY: 'user_identity',
  CONNECTED_ACCOUNT: 'connected_account',
  SYNC_JOB: 'sync_job',
  EMAIL_MESSAGE: 'email_message',
  EMAIL_THREAD: 'email_thread',
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
