import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/auth-controller';
import { authenticate } from '../middlewares/authenticate-middleware';
import { validateRequest } from '../middlewares/validate-middleware';
import { oauthCallbackQuerySchema } from '../validations/auth-validation';

const router = Router();
const oauthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/google', oauthRateLimiter, AuthController.startGoogle);
router.get(
  '/google/callback',
  oauthRateLimiter,
  validateRequest(oauthCallbackQuerySchema, 'query'),
  AuthController.googleCallback
);
router.get('/microsoft', oauthRateLimiter, AuthController.startMicrosoft);
router.get(
  '/microsoft/callback',
  oauthRateLimiter,
  validateRequest(oauthCallbackQuerySchema, 'query'),
  AuthController.microsoftCallback
);
router.get('/me', authenticate, AuthController.me);
router.post('/logout', AuthController.logout);

export default router;
