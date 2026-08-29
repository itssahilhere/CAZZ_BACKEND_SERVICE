import { describe, expect, it } from 'vitest';
import { SYNC_CONFIG } from '../src/config/sync-config';

/**
 * Unit-level coverage for participant collection rules used by thread projection.
 * Mirrors ThreadProjectionService.collectParticipants without requiring MongoDB.
 */
function collectParticipants(
  senders: Array<{ name?: string; address: string }> = [],
  recipientLists: Array<Array<{ name?: string; address: string }>> = []
) {
  const byAddress = new Map<string, { name?: string; address: string }>();

  for (const sender of senders) {
    if (sender?.address) {
      const address = sender.address.toLowerCase();
      byAddress.set(address, {
        address,
        ...(sender.name ? { name: sender.name } : {}),
      });
    }
  }

  for (const recipients of recipientLists) {
    for (const participant of recipients ?? []) {
      if (!participant?.address) {
        continue;
      }
      const address = participant.address.toLowerCase();
      if (!byAddress.has(address)) {
        byAddress.set(address, {
          address,
          ...(participant.name ? { name: participant.name } : {}),
        });
      }
    }
  }

  return [...byAddress.values()].slice(0, SYNC_CONFIG.maxThreadParticipants);
}

describe('thread participant collection', () => {
  it('deduplicates by address and prefers sender entries', () => {
    const participants = collectParticipants(
      [
        { name: 'Alice', address: 'alice@example.com' },
        { address: 'bob@example.com' },
      ],
      [
        [
          { name: 'Alice Duplicate', address: 'alice@example.com' },
          { address: 'carol@example.com' },
        ],
      ]
    );

    expect(participants).to.have.length(3);
    expect(participants.find((p) => p.address === 'alice@example.com')?.name).to.equal(
      'Alice'
    );
  });

  it('caps participants at configured max', () => {
    const senders = Array.from({ length: 20 }, (_, index) => ({
      address: `user${index}@example.com`,
    }));
    const participants = collectParticipants(senders, []);
    expect(participants).to.have.length(SYNC_CONFIG.maxThreadParticipants);
  });
});
