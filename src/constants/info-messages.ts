/**
 * Success / info messages for API responses.
 */
export const INFO_MESSAGES = {
  USER: {
    CREATED: 'User created successfully',
    UPDATED: 'User updated successfully',
    FETCHED: 'User fetched successfully',
  },
  CONNECTED_ACCOUNT: {
    CREATED: 'Connected account linked successfully',
    UPDATED: 'Connected account updated successfully',
    FETCHED: 'Connected accounts fetched successfully',
    DISCONNECTED: 'Connected account disconnected successfully',
  },
  SYNC_JOB: {
    CREATED: 'Sync job created successfully',
    FETCHED: 'Sync jobs fetched successfully',
  },
  EMAIL_MESSAGE: {
    FETCHED: 'Email messages fetched successfully',
  },
  AUTH: {
    LOGIN_SUCCESS: 'Login successful',
    LOGOUT_SUCCESS: 'Logout successful',
  },
} as const;
