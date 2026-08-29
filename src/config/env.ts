import dotenv from 'dotenv';
import { AIProviderName, AI_PROVIDER_NAME_VALUES } from '../types/enums';

dotenv.config();

/**
 * Environment variable validation and typed access.
 * Fails fast on startup if required variables are missing.
 */

const REQUIRED_AUTH = [
  'MONGODB_URI',
  'JWT_SECRET',
  'TOKEN_ENCRYPTION_KEY',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  // 'MICROSOFT_CLIENT_ID',
  // 'MICROSOFT_CLIENT_SECRET',
  // 'MICROSOFT_TENANT_ID',
  // 'MICROSOFT_REDIRECT_URI',
  'FRONTEND_ORIGIN',
] as const;

// Validate required variables exist
for (const key of REQUIRED_AUTH) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

if (!/^[a-f0-9]{64}$/i.test(process.env.TOKEN_ENCRYPTION_KEY as string)) {
  throw new Error('TOKEN_ENCRYPTION_KEY must be exactly 64 hexadecimal characters');
}

if ((process.env.JWT_SECRET as string).length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters');
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '1d';
const durationMatch = /^(\d+)([smhd])$/.exec(jwtExpiresIn);
if (!durationMatch) {
  throw new Error('JWT_EXPIRES_IN must use the format <number><s|m|h|d>');
}

const durationMultipliers = { s: 1, m: 60, h: 3600, d: 86400 } as const;
const jwtExpiresInSeconds =
  Number(durationMatch[1]) *
  durationMultipliers[durationMatch[2] as keyof typeof durationMultipliers];

const aiProviderValue = process.env.AI_PROVIDER ?? AIProviderName.GEMINI;
if (!AI_PROVIDER_NAME_VALUES.includes(aiProviderValue as AIProviderName)) {
  throw new Error(`Invalid AI_PROVIDER: ${aiProviderValue}`);
}

const ruleConfidenceThreshold = Number(process.env.RULE_CONFIDENCE_THRESHOLD ?? 0.8);
if (
  !Number.isFinite(ruleConfidenceThreshold) ||
  ruleConfidenceThreshold < 0 ||
  ruleConfidenceThreshold > 1
) {
  throw new Error('RULE_CONFIDENCE_THRESHOLD must be a number between 0 and 1');
}

const aiTemperature = Number(process.env.AI_TEMPERATURE ?? 0);
if (!Number.isFinite(aiTemperature) || aiTemperature < 0 || aiTemperature > 2) {
  throw new Error('AI_TEMPERATURE must be a number between 0 and 2');
}

const aiMaxOutputTokens = Number(process.env.AI_MAX_OUTPUT_TOKENS ?? 500);
if (!Number.isInteger(aiMaxOutputTokens) || aiMaxOutputTokens <= 0) {
  throw new Error('AI_MAX_OUTPUT_TOKENS must be a positive integer');
}

const aiTopP = Number(process.env.AI_TOP_P ?? 1);
if (!Number.isFinite(aiTopP) || aiTopP < 0 || aiTopP > 1) {
  throw new Error('AI_TOP_P must be a number between 0 and 1');
}

const syncInitialMessageLimit = Number(
  process.env.SYNC_INITIAL_MESSAGE_LIMIT ?? 100
);
if (
  !Number.isInteger(syncInitialMessageLimit) ||
  syncInitialMessageLimit <= 0 ||
  syncInitialMessageLimit > 500
) {
  throw new Error(
    'SYNC_INITIAL_MESSAGE_LIMIT must be an integer between 1 and 500'
  );
}

/**
 * Typed environment configuration.
 * Add new variables here as phases progress.
 */
export const env = {
  // Core
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  mongodbUri: process.env.MONGODB_URI as string,
  
  // Authentication (Phase 1)
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn,
  jwtExpiresInSeconds,
  tokenEncryptionKey: process.env.TOKEN_ENCRYPTION_KEY as string,
  
  // Google OAuth (Phase 1)
  googleClientId: process.env.GOOGLE_CLIENT_ID as string,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI as string,
  googleMailboxRedirectUri:
    process.env.GOOGLE_MAILBOX_REDIRECT_URI ||
    (process.env.GOOGLE_REDIRECT_URI as string).replace('/auth/', '/mailboxes/'),
  
  // Microsoft OAuth (Phase 1)
  microsoftClientId: process.env.MICROSOFT_CLIENT_ID as string,
  microsoftClientSecret: process.env.MICROSOFT_CLIENT_SECRET as string,
  microsoftTenantId: process.env.MICROSOFT_TENANT_ID as string,
  microsoftRedirectUri: process.env.MICROSOFT_REDIRECT_URI as string,
  microsoftMailboxRedirectUri:
    process.env.MICROSOFT_MAILBOX_REDIRECT_URI ||
    (process.env.MICROSOFT_REDIRECT_URI as string).replace(
      '/auth/',
      '/mailboxes/'
    ),
  
  // Frontend (Phase 1)
  frontendOrigin: process.env.FRONTEND_ORIGIN as string,
  
  // Gmail Push (Phase 2)
  gcpPubsubTopicName: process.env.GCP_PUBSUB_TOPIC_NAME,
  
  // Redis (Phase 2)
  redisUrl: process.env.REDIS_URL,
  
  // Sync (Module 2)
  syncInitialMessageLimit,

  // AI classification foundation
  geminiApiKey: process.env.GEMINI_API_KEY,
  aiProvider: aiProviderValue as AIProviderName,
  aiModel: process.env.AI_MODEL || 'gemini-2.0-flash',
  ruleConfidenceThreshold,
  aiTemperature,
  aiMaxOutputTokens,
  aiTopP,
} as const;

/**
 * Type-safe check for whether we're in production.
 */
export const isProduction = env.nodeEnv === 'production';
