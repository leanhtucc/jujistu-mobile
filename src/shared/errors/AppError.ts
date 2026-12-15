/**
 * Các loại lỗi có cấu trúc của app JUJISTU. Mọi lỗi ném có chủ đích nên kế thừa `AppError`
 * để error boundary, logger và http-client phân biệt được lỗi vận hành với crash bất ngờ.
 */

export type TAppErrorCode =
  | 'NETWORK_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR';

/**
 * Lỗi gốc cho mọi lỗi vận hành do code JUJISTU ném ra.
 * Lỗi vận hành là kịch bản thất bại dự kiến (timeout mạng, input sai, token hết hạn), khác lỗi lập trình;
 * cờ `isOperational` cho handler toàn cục chọn giữa phục hồi nhẹ nhàng và báo crash.
 */
export class AppError extends Error {
  readonly code: TAppErrorCode;
  readonly isOperational: boolean;
  override readonly cause?: Error;

  constructor(
    message: string,
    code: TAppErrorCode = 'UNKNOWN_ERROR',
    options?: { isOperational?: boolean; cause?: Error },
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.isOperational = options?.isOperational ?? true;
    this.cause = options?.cause;
  }
}

/** Lỗi mạng có thể phục hồi (timeout, DNS, kết nối bị từ chối...). */
export class NetworkError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'NETWORK_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'NetworkError';
  }
}

/** Phiên người dùng không hợp lệ hoặc hết hạn, cần đăng nhập lại. */
export class AuthenticationError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'AUTHENTICATION_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'AuthenticationError';
  }
}

/** Dữ liệu vào hoặc phản hồi không qua được kiểm tra schema. */
export class ValidationError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'VALIDATION_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'ValidationError';
  }
}

/** Type guard thu hẹp `unknown` về `AppError`. */
export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
