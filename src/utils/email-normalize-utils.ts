import { SYNC_CONFIG } from '../config/sync-config';
import { EmailParticipant } from '../interfaces/email-message-interface';

/**
 * Parse "Name <addr@example.com>" or bare address into EmailParticipant.
 */
export function parseEmailAddress(raw?: string | null): EmailParticipant | null {
  if (!raw) {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const angled = /^(?:"([^"]+)"|([^<]*?))\s*<([^>]+)>$/.exec(trimmed);
  if (angled) {
    const name = (angled[1] ?? angled[2] ?? '').trim();
    const address = angled[3].trim().toLowerCase();
    if (!address.includes('@')) {
      return null;
    }
    return name ? { name, address } : { address };
  }

  if (/^[^\s<>]+@[^\s<>]+$/.test(trimmed)) {
    return { address: trimmed.toLowerCase() };
  }

  return { address: trimmed.toLowerCase() };
}

/**
 * Parse a comma-separated address header into participants.
 */
export function parseAddressList(raw?: string | null): EmailParticipant[] {
  if (!raw) {
    return [];
  }

  const parts: string[] = [];
  let current = '';
  let inQuotes = false;

  for (const char of raw) {
    if (char === '"') {
      inQuotes = !inQuotes;
      current += char;
      continue;
    }
    if (char === ',' && !inQuotes) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) {
    parts.push(current);
  }

  return parts
    .map((part) => parseEmailAddress(part))
    .filter((p): p is EmailParticipant => p !== null);
}

/**
 * Truncate preview text to the configured length.
 */
export function truncatePreview(
  text: string,
  maxLength = SYNC_CONFIG.bodyPreviewLength
): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 1)}…`;
}

/**
 * Strip simple HTML tags for a plain-text preview.
 */
export function htmlToPlainPreview(html: string): string {
  return truncatePreview(
    html
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
  );
}

/**
 * Run async work over items with a fixed concurrency limit.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) {
    return [];
  }

  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (nextIndex < items.length) {
        const current = nextIndex;
        nextIndex += 1;
        results[current] = await worker(items[current]);
      }
    }
  );

  await Promise.all(runners);
  return results;
}
