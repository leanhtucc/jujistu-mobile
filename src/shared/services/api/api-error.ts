import {
  AppError,
  AuthenticationError,
  NetworkError,
  ValidationError,
} from '@jujistu/shared/errors/AppError';

/**
 * Các lớp lỗi riêng cho lỗi tầng HTTP: bổ sung cho code gốc của `AppError` các nhóm theo status
 * để feature xử lý lỗi ở đúng mức chi tiết cần thiết.
 */

/** Lỗi 403: đã đăng nhập nhưng không có quyền. */
export class ForbiddenError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'AUTHENTICATION_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'ForbiddenError';
  }
}

/** Lỗi 404: không tìm thấy tài nguyên. */
export class NotFoundError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'VALIDATION_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'NotFoundError';
  }
}

/** Lỗi 429: gọi quá nhiều request. */
export class RateLimitError extends AppError {
  constructor(message: string, options?: { cause?: Error }) {
    super(message, 'NETWORK_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'RateLimitError';
  }
}

/** Lỗi 5xx từ server; giữ `statusCode` gốc. */
export class ServerError extends AppError {
  readonly statusCode: number;

  constructor(
    message: string,
    statusCode: number,
    options?: { cause?: Error },
  ) {
    super(message, 'UNKNOWN_ERROR', {
      isOperational: true,
      cause: options?.cause,
    });
    this.name = 'ServerError';
    this.statusCode = statusCode;
  }
}

/**
 * Đổi response HTTP lỗi thành subclass `AppError` tương ứng với status.
 * Hàm KHÔNG ném lỗi mà trả về, để nơi gọi tự quyết định ném, trả hay xếp hàng.
 */
export function normalizeHttpError(status: number, body: unknown): AppError {
  // Ưu tiên `message` của body nếu server trả về, không thì dùng câu mặc định theo status
  const message =
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof (body as Record<string, unknown>).message === 'string'
      ? ((body as Record<string, unknown>).message as string)
      : `Request failed with status ${status}`;

  // Ánh xạ status sang loại lỗi; 400/409/422 đều là lỗi dữ liệu nên dùng ValidationError
  switch (true) {
    case status === 400:
      return new ValidationError(message);
    case status === 401:
      return new AuthenticationError(message);
    case status === 403:
      return new ForbiddenError(message);
    case status === 404:
      return new NotFoundError(message);
    case status === 409:
      return new ValidationError(message);
    case status === 422:
      return new ValidationError(message);
    case status === 429:
      return new RateLimitError(message);
    case status >= 500:
      return new ServerError(message, status);
    default:
      return new AppError(message, 'UNKNOWN_ERROR');
  }
}

/** Đổi lỗi từ fetch/mạng (kể cả timeout, abort) thành `NetworkError`, giữ lỗi gốc làm `cause`. */
export function normalizeNetworkError(error: unknown): NetworkError {
  const cause = error instanceof Error ? error : undefined;
  const message =
    cause?.message ?? 'A network error occurred. Please check your connection.';
  return new NetworkError(message, { cause });
}
