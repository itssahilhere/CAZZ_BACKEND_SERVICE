import { ErrorRequestHandler } from 'express';
import { BaseError } from '../utils/errors-utils';
import { ERROR_MESSAGES } from '../utils/error-messages';
import { ResponseUtil } from '../utils/response-utils';

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof BaseError) {
    if (error.headers) {
      for (const [name, value] of Object.entries(error.headers)) {
        res.setHeader(name, value);
      }
    }
    res
      .status(error.statusCode)
      .json(ResponseUtil.error(error.code, error.message));
    return;
  }

  console.error('Unhandled request error', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  const fallback = ERROR_MESSAGES.SERVER_ERRORS.INTERNAL_SERVER_ERROR;
  res
    .status(fallback.status)
    .json(ResponseUtil.error(fallback.code, fallback.message));
};
