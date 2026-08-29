import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { MailboxController } from '../controllers/mailbox-controller';
import { SyncController } from '../controllers/sync-controller';
import { authenticate } from '../middlewares/authenticate-middleware';
import { validateRequest } from '../middlewares/validate-middleware';
import { oauthCallbackQuerySchema } from '../validations/auth-validation';
import { mailboxIdParamsSchema } from '../validations/mailbox-validation';

const router = Router();
const oauthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/', authenticate, MailboxController.list);
router.get(
  '/google/connect',
  oauthRateLimiter,
  authenticate,
  MailboxController.startGoogle
);
router.get(
  '/google/callback',
  oauthRateLimiter,
  validateRequest(oauthCallbackQuerySchema, 'query'),
  MailboxController.googleCallback
);
router.get(
  '/microsoft/connect',
  oauthRateLimiter,
  authenticate,
  MailboxController.startMicrosoft
);
router.get(
  '/microsoft/callback',
  oauthRateLimiter,
  validateRequest(oauthCallbackQuerySchema, 'query'),
  MailboxController.microsoftCallback
);
router.post(
  '/:mailboxId/sync',
  authenticate,
  validateRequest(mailboxIdParamsSchema, 'params'),
  SyncController.start
);
router.get(
  '/:mailboxId/sync-status',
  authenticate,
  validateRequest(mailboxIdParamsSchema, 'params'),
  SyncController.status
);
router.delete(
  '/:mailboxId',
  authenticate,
  validateRequest(mailboxIdParamsSchema, 'params'),
  MailboxController.disconnect
);

export default router;
