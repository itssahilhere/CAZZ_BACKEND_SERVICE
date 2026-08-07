export interface ErrorResponse {
  code: string;
  description: string;
}

/**
 * Root custom error with stable API code and HTTP status.
 */
export class BaseError extends Error {
  public code: string;
  public statusCode: number;
  public headers?: Record<string, string>;

  constructor(
    code: string,
    description: string,
    statusCode: number = 500,
    headers?: Record<string, string>
  ) {
    super(description);
    this.code = code;
    this.statusCode = statusCode;
    this.headers = headers;
    this.name = this.constructor.name;
  }

  toResponse(): ErrorResponse {
    return {
      code: this.code,
      description: this.message,
    };
  }
}

export class ClientError extends BaseError {
  constructor(code: string, description: string, headers?: Record<string, string>) {
    super(code, description, 400, headers);
  }
}

export class UnauthorizedError extends BaseError {
  constructor(code: string, description: string, headers?: Record<string, string>) {
    super(code, description, 401, headers);
  }
}

export class ForbiddenError extends BaseError {
  constructor(code: string, description: string, headers?: Record<string, string>) {
    super(code, description, 403, headers);
  }
}

export class NotFoundError extends BaseError {
  constructor(code: string, description: string) {
    super(code, description, 404);
  }
}

export class ServerError extends BaseError {
  constructor(code: string, description: string) {
    super(code, description, 500);
  }
}

/**
 * Create a typed error from an ERROR_MESSAGES entry.
 */
export const throwError = (
  errorMessage: { code: string; message: string; status: number },
  headers?: Record<string, string>
): BaseError => {
  switch (errorMessage.status) {
    case 400:
      return new ClientError(errorMessage.code, errorMessage.message, headers);
    case 401:
      return new UnauthorizedError(errorMessage.code, errorMessage.message, headers);
    case 403:
      return new ForbiddenError(errorMessage.code, errorMessage.message, headers);
    case 404:
      return new NotFoundError(errorMessage.code, errorMessage.message);
    case 500:
      return new ServerError(errorMessage.code, errorMessage.message);
    default:
      return new BaseError(errorMessage.code, errorMessage.message, errorMessage.status, headers);
  }
};

/**
 * Create a Joi validation ClientError with a dynamic message.
 */
export const throwJoiValidationError = (
  message: string,
  headers?: Record<string, string>
): BaseError => {
  return new ClientError('CAZZ-40002', message, headers);
};

/**
 * Type guard for CAZZ custom errors.
 */
export const isCustomError = (error: unknown): error is BaseError => {
  return error instanceof BaseError;
};
