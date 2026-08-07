export interface SuccessResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ErrorApiResponse {
  code: string;
  description: string;
  timestamp: string;
}

/**
 * Builds consistent API success and error response envelopes.
 */
export class ResponseUtil {
  /**
   * Create a consistent success response.
   */
  static success<T>(message: string, data: T): SuccessResponse<T> {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Create a consistent error response.
   */
  static error(code: string, description: string): ErrorApiResponse {
    return {
      code,
      description,
      timestamp: new Date().toISOString(),
    };
  }
}
