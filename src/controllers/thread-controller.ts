import { NextFunction, Request, Response } from 'express';
import { INFO_MESSAGES } from '../constants/info-messages';
import { EmailMessageListItemDto } from '../dtos/email-detail-dto';
import { EmailThreadResponseDto } from '../dtos/email-thread-dto';
import { EmailThread } from '../interfaces/email-thread-interface';
import { ThreadService } from '../services/thread-service';
import { toDto, toDtoList } from '../utils/dto-mapper';
import { ResponseUtil } from '../utils/response-utils';

function toThreadDto(thread: EmailThread): EmailThreadResponseDto {
  return toDto(EmailThreadResponseDto, {
    ...(thread as unknown as Record<string, unknown>),
    _id: thread._id,
    mailboxId: String(thread.connectedAccountId),
  });
}

export class ThreadController {
  static async list(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { page, limit, mailboxId } = req.query as {
        page?: number;
        limit?: number;
        mailboxId?: string;
      };
      const result = await ThreadService.list(req.userId as string, {
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        mailboxId,
      });

      res.json(
        ResponseUtil.success(INFO_MESSAGES.EMAIL_THREAD.LIST_FETCHED, {
          items: result.items.map(toThreadDto),
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        })
      );
    } catch (error) {
      next(error);
    }
  }

  static async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const thread = await ThreadService.getById(
        req.userId as string,
        String(req.params.threadId)
      );
      res.json(
        ResponseUtil.success(
          INFO_MESSAGES.EMAIL_THREAD.FETCHED,
          toThreadDto(thread)
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async listMessages(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { page, limit } = req.query as {
        page?: number;
        limit?: number;
      };
      const result = await ThreadService.listMessages(
        req.userId as string,
        String(req.params.threadId),
        {
          page: page ? Number(page) : undefined,
          limit: limit ? Number(limit) : undefined,
        }
      );

      res.json(
        ResponseUtil.success(INFO_MESSAGES.EMAIL_THREAD.MESSAGES_FETCHED, {
          items: toDtoList(EmailMessageListItemDto, result.items),
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        })
      );
    } catch (error) {
      next(error);
    }
  }
}
