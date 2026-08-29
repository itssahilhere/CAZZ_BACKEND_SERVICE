import { describe, expect, it } from 'vitest';
import { EmailImportance } from '../src/types/enums';
import { normalizeGmailMessage } from '../src/services/google-email-provider';
import { normalizeGraphMessage } from '../src/services/microsoft-email-provider';
import {
  htmlToPlainPreview,
  parseAddressList,
  parseEmailAddress,
  truncatePreview,
} from '../src/utils/email-normalize-utils';
import { classifySyncErrorRetryable } from '../src/services/sync-runner';

describe('email-normalize-utils', () => {
  it('parses bare and named email addresses', () => {
    expect(parseEmailAddress('alice@example.com')).to.deep.equal({
      address: 'alice@example.com',
    });
    expect(parseEmailAddress('Alice <alice@example.com>')).to.deep.equal({
      name: 'Alice',
      address: 'alice@example.com',
    });
  });

  it('parses comma-separated address lists with quoted names', () => {
    const participants = parseAddressList(
      '"Doe, Jane" <jane@example.com>, bob@example.com'
    );
    expect(participants).to.have.length(2);
    expect(participants[0].address).to.equal('jane@example.com');
    expect(participants[1].address).to.equal('bob@example.com');
  });

  it('truncates previews and strips HTML', () => {
    expect(truncatePreview('a'.repeat(250)).length).to.be.at.most(200);
    expect(htmlToPlainPreview('<p>Hello&nbsp;<b>world</b></p>')).to.equal(
      'Hello world'
    );
  });
});

describe('normalizeGmailMessage', () => {
  it('maps Gmail labels into read/starred/importance flags', () => {
    const normalized = normalizeGmailMessage({
      id: 'msg-1',
      threadId: 'thread-1',
      labelIds: ['INBOX', 'UNREAD', 'STARRED', 'IMPORTANT'],
      snippet: 'Hello from Gmail',
      internalDate: '1700000000000',
      payload: {
        headers: [
          { name: 'From', value: 'Alice <alice@example.com>' },
          { name: 'To', value: 'bob@example.com' },
          { name: 'Subject', value: 'Test subject' },
          { name: 'Message-Id', value: '<id@mail>' },
        ],
        mimeType: 'text/plain',
        body: {
          data: Buffer.from('Plain body text').toString('base64url'),
        },
      },
    });

    expect(normalized).to.not.equal(null);
    expect(normalized?.providerMessageId).to.equal('msg-1');
    expect(normalized?.conversationId).to.equal('thread-1');
    expect(normalized?.isRead).to.equal(false);
    expect(normalized?.starred).to.equal(true);
    expect(normalized?.importance).to.equal(EmailImportance.HIGH);
    expect(normalized?.sender.address).to.equal('alice@example.com');
    expect(normalized?.bodyPreview).to.include('Plain body text');
  });
});

describe('normalizeGraphMessage', () => {
  it('maps Graph flags and importance', () => {
    const normalized = normalizeGraphMessage({
      id: 'graph-1',
      conversationId: 'conv-1',
      subject: 'Graph subject',
      bodyPreview: 'Preview text',
      receivedDateTime: '2024-01-01T12:00:00Z',
      isRead: true,
      flag: { flagStatus: 'flagged' },
      importance: 'high',
      hasAttachments: true,
      from: {
        emailAddress: { name: 'Alice', address: 'alice@example.com' },
      },
      toRecipients: [
        { emailAddress: { address: 'bob@example.com' } },
      ],
      internetMessageId: '<graph@mail>',
    });

    expect(normalized).to.not.equal(null);
    expect(normalized?.conversationId).to.equal('conv-1');
    expect(normalized?.isRead).to.equal(true);
    expect(normalized?.starred).to.equal(true);
    expect(normalized?.importance).to.equal(EmailImportance.HIGH);
    expect(normalized?.hasAttachments).to.equal(true);
    expect(normalized?.headers.messageId).to.equal('<graph@mail>');
  });

  it('falls back conversationId to message id when missing', () => {
    const normalized = normalizeGraphMessage({
      id: 'solo-1',
      subject: 'Solo',
      bodyPreview: 'x',
      receivedDateTime: '2024-01-01T12:00:00Z',
      from: { emailAddress: { address: 'a@example.com' } },
    });
    expect(normalized?.conversationId).to.equal('solo-1');
  });
});

describe('classifySyncErrorRetryable', () => {
  it('treats 429 and 5xx as retryable', () => {
    expect(classifySyncErrorRetryable({ retryable: true })).to.equal(true);
    expect(classifySyncErrorRetryable({ status: 429 })).to.equal(true);
    expect(classifySyncErrorRetryable({ status: 503 })).to.equal(true);
    expect(classifySyncErrorRetryable({ status: 401 })).to.equal(false);
    expect(classifySyncErrorRetryable(new Error('boom'))).to.equal(false);
  });
});
