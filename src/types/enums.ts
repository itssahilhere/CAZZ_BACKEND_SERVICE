/**
 * Email provider types.
 */
export enum Provider {
  GOOGLE = 'google',
  MICROSOFT = 'microsoft',
}

export enum OAuthIntent {
  LOGIN = 'login',
  CONNECT = 'connect',
}

/**
 * User account status.
 */
export enum UserStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DELETED = 'deleted',
}

/**
 * Connected account status.
 */
export enum ConnectedAccountStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
  ERROR = 'error',
  DISCONNECTED = 'disconnected',
}

/**
 * Sync activity status on a connected account.
 */
export enum SyncState {
  IDLE = 'idle',
  RUNNING = 'running',
  FAILED = 'failed',
}

/**
 * Type of sync job.
 */
export enum SyncKind {
  INITIAL = 'initial',
  INCREMENTAL = 'incremental',
  BACKFILL = 'backfill',
}

/**
 * Sync job lifecycle status.
 */
export enum SyncJobStatus {
  QUEUED = 'queued',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

/**
 * Provider-independent email classification categories.
 */
export enum EmailCategory {
  OTP = 'otp',
  GITHUB = 'github',
  FINANCE = 'finance',
  SHOPPING = 'shopping',
  LINKEDIN = 'linkedin',
  CALENDAR = 'calendar',
  TRAVEL = 'travel',
  BILLS = 'bills',
  RECEIPTS = 'receipts',
  NEWSLETTER = 'newsletter',
  PROMOTION = 'promotion',
  SOCIAL = 'social',
  OTHER = 'other',
}

/**
 * User-facing importance assigned during classification.
 */
export enum EmailImportance {
  HIGH = 'high',
  NORMAL = 'normal',
  LOW = 'low',
}

/**
 * AI backends supported by the provider abstraction.
 */
export enum AIProviderName {
  GEMINI = 'gemini',
  OPENAI = 'openai',
  CLAUDE = 'claude',
  GROQ = 'groq',
  OLLAMA = 'ollama',
}

/**
 * Business capability represented by a prompt definition.
 */
export enum PromptType {
  CLASSIFICATION = 'classification',
  SUMMARY = 'summary',
  REPLY = 'reply',
  ACTION_ITEMS = 'action_items',
  REMINDER = 'reminder',
}

/**
 * Identifies whether a result came from deterministic rules or AI.
 */
export enum ClassificationSource {
  RULE = 'rule',
  AI = 'ai',
}

/** Array versions for Mongoose enum validation. */
export const PROVIDER_VALUES = Object.values(Provider);
export const OAUTH_INTENT_VALUES = Object.values(OAuthIntent);
export const USER_STATUS_VALUES = Object.values(UserStatus);
export const CONNECTED_ACCOUNT_STATUS_VALUES = Object.values(ConnectedAccountStatus);
export const SYNC_STATE_VALUES = Object.values(SyncState);
export const SYNC_KIND_VALUES = Object.values(SyncKind);
export const SYNC_JOB_STATUS_VALUES = Object.values(SyncJobStatus);
export const EMAIL_CATEGORY_VALUES = Object.values(EmailCategory);
export const EMAIL_IMPORTANCE_VALUES = Object.values(EmailImportance);
export const AI_PROVIDER_NAME_VALUES = Object.values(AIProviderName);
export const PROMPT_TYPE_VALUES = Object.values(PromptType);
export const CLASSIFICATION_SOURCE_VALUES = Object.values(ClassificationSource);
