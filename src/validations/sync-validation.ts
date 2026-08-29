import Joi from 'joi';
import { SYNC_CONFIG } from '../config/sync-config';

export const objectIdParamsSchema = (field: string) =>
  Joi.object({
    [field]: Joi.string().hex().length(24).required(),
  });

export const threadIdParamsSchema = objectIdParamsSchema('threadId');
export const emailIdParamsSchema = objectIdParamsSchema('emailId');

export const paginationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(SYNC_CONFIG.maxPageSize)
    .default(SYNC_CONFIG.defaultPageSize),
});

export const threadListQuerySchema = paginationQuerySchema.keys({
  mailboxId: Joi.string().hex().length(24).optional(),
});
