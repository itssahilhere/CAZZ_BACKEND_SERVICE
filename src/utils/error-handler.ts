import { BaseError, isCustomError } from './errors-utils';
import { ERROR_MESSAGES, ErrorMessageEntry } from './error-messages';
import { ResponseUtil } from './response-utils';

/**
 * Minimal response surface so ErrorHandler can work before Express is added (M1).
 */
export interface HttpResponseLike {
  status(code: number): { json(body: unknown): void };
}

/**
 * Centralized error handling for controllers and services.
 */
export class ErrorHandler {
  /**
   * Handle errors in controller methods.
   */
  static handleControllerError(
    error: unknown,
    res: HttpResponseLike,
    context?: Record<string, unknown>
  ): void {
    if (error instanceof BaseError) {
      res.status(error.statusCode).json(ResponseUtil.error(error.code, error.message));
      return;
    }

    if (context) {
      console.error('Unexpected controller error', {
        ...context,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
    }

    const fallback = ERROR_MESSAGES.SERVER_ERRORS.INTERNAL_SERVER_ERROR;
    res.status(fallback.status).json(ResponseUtil.error(fallback.code, fallback.message));
  }

  /**
   * Handle errors in service methods. Re-throws custom errors; wraps unknowns.
   */
  static handleServiceError(
    error: unknown,
    context: Record<string, unknown>,
    fallbackError: ErrorMessageEntry = ERROR_MESSAGES.SERVER_ERRORS.INTERNAL_SERVER_ERROR
  ): never {
    if (isCustomError(error)) {
      throw error;
    }

    const serviceName = context.serviceName
      ? `${String(context.serviceName)} ${String(context.method ?? '')} error`.trim()
      : context.method
        ? `Service ${String(context.method)} error`
        : 'Service error';

    console.error(serviceName, {
      ...context,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    throw new BaseError(fallbackError.code, fallbackError.message, fallbackError.status);
  }
}
