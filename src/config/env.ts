import dotenv from 'dotenv';
import { AIProviderName, AI_PROVIDER_NAME_VALUES } from '../types/enums';

dotenv.config();

/**
 * Environment variable validation and typed access.
 * Fails fast on startup if required variables are missing.
 */

// Phase 0: Only database connection is required for models
const REQUIRED_PHASE_0 = ['MONGODB_URI'] as const;

// Validate required variables exist
for (const key of REQUIRED_PHASE_0) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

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
  jwtSecret: process.env.JWT_SECRET,
  tokenEncryptionKey: process.env.TOKEN_ENCRYPTION_KEY,
  
  // Google OAuth (Phase 1)
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI,
  
  // Microsoft OAuth (Phase 1)
  microsoftClientId: process.env.MICROSOFT_CLIENT_ID,
  microsoftClientSecret: process.env.MICROSOFT_CLIENT_SECRET,
  microsoftTenantId: process.env.MICROSOFT_TENANT_ID,
  microsoftRedirectUri: process.env.MICROSOFT_REDIRECT_URI,
  
  // Frontend (Phase 1)
  frontendOrigin: process.env.FRONTEND_ORIGIN,
  
  // Gmail Push (Phase 2)
  gcpPubsubTopicName: process.env.GCP_PUBSUB_TOPIC_NAME,
  
  // Redis (Phase 2)
  redisUrl: process.env.REDIS_URL,
  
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
