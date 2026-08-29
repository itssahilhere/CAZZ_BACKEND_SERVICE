import mongoose, { Model, Schema } from 'mongoose';
import { COLLECTIONS } from '../constants/collections';
import { EmailParticipant } from '../interfaces/email-message-interface';
import { EmailThread } from '../interfaces/email-thread-interface';
import { PROVIDER_VALUES } from '../types/enums';

const participantSubdocSchema = new Schema<EmailParticipant>(
  {
    name: { type: String, trim: true },
    address: { type: String, required: true, lowercase: true, trim: true },
  },
  { _id: false }
);

/**
 * EmailThread schema — denormalized inbox list projection.
 */
const emailThreadSchema = new Schema<EmailThread>(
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
    provider: {
      type: String,
      enum: PROVIDER_VALUES,
      required: true,
    },
    conversationId: {
      type: String,
      required: true,
    },
    latestSubject: {
      type: String,
      default: '',
    },
    latestSnippet: {
      type: String,
      default: '',
    },
    latestSender: {
      type: participantSubdocSchema,
      required: true,
    },
    latestReceivedAt: {
      type: Date,
      required: true,
    },
    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    unreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    hasAttachments: {
      type: Boolean,
      default: false,
    },
    participants: {
      type: [participantSubdocSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: COLLECTIONS.EMAIL_THREAD,
  }
);

// Upsert target for thread projection
emailThreadSchema.index(
  { connectedAccountId: 1, conversationId: 1 },
  { name: 'idx_email_thread_account_conversation_unique', unique: true }
);

// Paginated inbox list ordered by latest activity
emailThreadSchema.index(
  { userId: 1, latestReceivedAt: -1 },
  { name: 'idx_email_thread_user_latest_desc' }
);

export const EmailThreadModel: Model<EmailThread> =
  mongoose.models.EmailThread ||
  mongoose.model<EmailThread>('EmailThread', emailThreadSchema);
