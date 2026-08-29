import { Router } from 'express';
import authRoutes from './auth-routes';
import emailRoutes from './email-routes';
import mailboxRoutes from './mailbox-routes';
import threadRoutes from './thread-routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/mailboxes', mailboxRoutes);
router.use('/threads', threadRoutes);
router.use('/emails', emailRoutes);

export default router;
