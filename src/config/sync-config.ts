import { env } from './env';

/**
 * Tunables for initial email sync.
 * Kept separate from env so adapters and runners share one source of truth.
 */
export const SYNC_CONFIG = {
  /** Max inbox messages to pull during initial sync. */
  initialMessageLimit: env.syncInitialMessageLimit,

  /** Provider list page size (Gmail max 500, Graph typical 25–100). */
  listPageSize: 50,

  /** Concurrent Gmail messages.get calls within a page. */
  fetchConcurrency: 5,

  /** RUNNING SyncJobs older than this are treated as abandoned. */
  staleJobThresholdMs: 15 * 60 * 1000,

  /** Max characters kept in bodyPreview during metadata sync. */
  bodyPreviewLength: 200,

  /** Refresh access tokens this many ms before expiry. */
  tokenExpirySkewMs: 60 * 1000,

  /** Max participants stored on a materialized thread. */
  maxThreadParticipants: 10,

  /** Default page size for thread and message list APIs. */
  defaultPageSize: 20,

  /** Hard cap on page size for list APIs. */
  maxPageSize: 100,
} as const;
