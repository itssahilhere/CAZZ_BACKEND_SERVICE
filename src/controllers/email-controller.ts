import { NextFunction, Request, Response } from 'express';
import { INFO_MESSAGES } from '../constants/info-messages';
import { EmailDetailResponseDto } from '../dtos/email-detail-dto';
import { EmailService } from '../services/email-service';
import { toDto } from '../utils/dto-mapper';
import { ResponseUtil } from '../utils/response-utils';

export class EmailController {
  static async getById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const email = await EmailService.getById(
        req.userId as string,
        String(req.params.emailId)
      );
      res.json(
        ResponseUtil.success(
          INFO_MESSAGES.EMAIL_MESSAGE.DETAIL_FETCHED,
          toDto(EmailDetailResponseDto, email)
        )
      );
    } catch (error) {
      next(error);
    }
  }
}
