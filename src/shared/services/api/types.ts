import { AppError } from '@jujistu/shared/errors/AppError';

export type TApiErrorBody = {
  code?: string;
  details?: unknown;
  message?: string;
};

/** Lỗi API kèm `status` HTTP và `body` gốc; status 0 được coi là lỗi mạng. */
export class ApiError extends AppError {
  readonly status: number;
  readonly body?: TApiErrorBody | unknown;

  constructor(message: string, status: number, body?: TApiErrorBody | unknown) {
    super(message, status === 0 ? 'NETWORK_ERROR' : 'UNKNOWN_ERROR');
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export type TApiRequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown;
  headers?: Record<string, string>;
  /** Không gắn Bearer token vào request này. */
  skipAuth?: boolean;
  /** Timeout riêng cho request (ms); mặc định `API_TIMEOUT_MS`. */
  timeoutMs?: number;
  /** false thì request không được tính vào bộ đếm loading overlay. */
  trackActivity?: boolean;
};
