import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import {
  EmailHeaders,
  EmailMessage,
  EmailParticipant,
} from '../interfaces/email-message-interface';

const participantSubdocSchema = new Schema<EmailParticipant>(
  {
    name: { type: String, trim: true },
    address: { type: String, required: true, lowercase: true, trim: true },
  },
  { _id: false }
);

const headersSubdocSchema = new Schema<EmailHeaders>(
  {
    listUnsubscribe: { type: String },
    listId: { type: String },
    precedence: { type: String },
    replyTo: { type: String },
    messageId: { type: String },
    inReplyTo: { type: String },
    references: { type: String },
  },
  { _id: false }
);

/**
 * EmailMessage schema — metadata only for MVP.
 */
const emailMessageSchema = new Schema<EmailMessage>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    connectedAccountId: {
      type: Schema.Types.ObjectId,
      ref: 'ConnectedAccount',
      required: true,
    },
    providerMessageId: {
      type: String,
      required: true,
    },
    conversationId: {
      type: String,
    },
    subject: {
      type: String,
      default: '',
    },
    sender: {
      type: participantSubdocSchema,
      required: true,
    },
    to: {
      type: [participantSubdocSchema],
      default: [],
    },
    cc: {
      type: [participantSubdocSchema],
      default: [],
    },
    bcc: {
      type: [participantSubdocSchema],
      default: [],
    },
    snippet: {
      type: String,
      default: '',
    },
    receivedAt: {
      type: Date,
      required: true,
    },
    labelIds: {
      type: [String],
      default: [],
    },
    folderId: {
      type: String,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    hasAttachments: {
      type: Boolean,
      default: false,
    },
    headers: {
      type: headersSubdocSchema,
      default: () => ({}),
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.EMAIL_MESSAGE,
  }
);

// Idempotent upsert per connected account
emailMessageSchema.index(
  { connectedAccountId: 1, providerMessageId: 1 },
  { name: 'idx_email_message_account_provider_message_unique', unique: true }
);

// Inbox list across all accounts for a user
emailMessageSchema.index(
  { userId: 1, receivedAt: -1 },
  { name: 'idx_email_message_user_received_desc' }
);

// Inbox list for a single connected account
emailMessageSchema.index(
  { connectedAccountId: 1, receivedAt: -1 },
  { name: 'idx_email_message_account_received_desc' }
);

export const EmailMessageModel: Model<EmailMessage> =
  mongoose.models.EmailMessage ||
  mongoose.model<EmailMessage>('EmailMessage', emailMessageSchema);
