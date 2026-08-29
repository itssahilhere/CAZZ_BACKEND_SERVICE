import { NextFunction, Request, Response } from 'express';
import { INFO_MESSAGES } from '../constants/info-messages';
import { EmailSyncService } from '../services/email-sync-service';
import { ResponseUtil } from '../utils/response-utils';

export class SyncController {
  static async start(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await EmailSyncService.start(
        req.userId as string,
        String(req.params.mailboxId)
      );
      res.status(202).json(
        ResponseUtil.success(INFO_MESSAGES.SYNC_JOB.STARTED, result)
      );
    } catch (error) {
      next(error);
    }
  }

  static async status(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await EmailSyncService.getStatus(
        req.userId as string,
        String(req.params.mailboxId)
      );
      res.json(
        ResponseUtil.success(INFO_MESSAGES.SYNC_JOB.STATUS_FETCHED, result)
      );
    } catch (error) {
      next(error);
    }
  }
}
