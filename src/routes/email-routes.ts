import { Router } from 'express';
import { EmailController } from '../controllers/email-controller';
import { authenticate } from '../middlewares/authenticate-middleware';
import { validateRequest } from '../middlewares/validate-middleware';
import { emailIdParamsSchema } from '../validations/sync-validation';

const router = Router();

router.get(
  '/:emailId',
  authenticate,
  validateRequest(emailIdParamsSchema, 'params'),
  EmailController.getById
);

export default router;
