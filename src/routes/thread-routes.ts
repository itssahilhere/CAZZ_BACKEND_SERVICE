import { Router } from 'express';
import { ThreadController } from '../controllers/thread-controller';
import { authenticate } from '../middlewares/authenticate-middleware';
import { validateRequest } from '../middlewares/validate-middleware';
import {
  paginationQuerySchema,
  threadIdParamsSchema,
  threadListQuerySchema,
} from '../validations/sync-validation';

const router = Router();

router.get(
  '/',
  authenticate,
  validateRequest(threadListQuerySchema, 'query'),
  ThreadController.list
);

router.get(
  '/:threadId',
  authenticate,
  validateRequest(threadIdParamsSchema, 'params'),
  ThreadController.getById
);

router.get(
  '/:threadId/messages',
  authenticate,
  validateRequest(threadIdParamsSchema, 'params'),
  validateRequest(paginationQuerySchema, 'query'),
  ThreadController.listMessages
);

export default router;
