process.env.MONGODB_URI ??= 'mongodb://localhost:27017/cazz_email_test';
process.env.JWT_SECRET ??= 'test-jwt-secret-that-is-at-least-32-characters';
process.env.TOKEN_ENCRYPTION_KEY ??=
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.GOOGLE_CLIENT_ID ??= 'google-test-client';
process.env.GOOGLE_CLIENT_SECRET ??= 'google-test-secret';
process.env.GOOGLE_REDIRECT_URI ??=
  'http://localhost:4000/api/v1/auth/google/callback';
process.env.MICROSOFT_CLIENT_ID ??= 'microsoft-test-client';
process.env.MICROSOFT_CLIENT_SECRET ??= 'microsoft-test-secret';
process.env.MICROSOFT_TENANT_ID ??= 'common';
process.env.MICROSOFT_REDIRECT_URI ??=
  'http://localhost:4000/api/v1/auth/microsoft/callback';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:5173';
process.env.SYNC_INITIAL_MESSAGE_LIMIT ??= '100';
