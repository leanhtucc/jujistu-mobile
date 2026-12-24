/**
 * HTTP client dùng chung: feature service -> apiRequest/apiClient (file này) -> fetch.
 * Gắn Bearer token, timeout, đếm request đang chạy và đổi lỗi thành `AppError`; gặp 401 thì gọi
 * unauthorized handler và retry đúng một lần.
 * Không làm ở đây: refresh token (handler do app đăng ký, xem `refresh-token.ts`) và xử lý dữ liệu nghiệp vụ.
 */
import { appConfig } from '@jujistu/shared/config/appConfig';
import { createLogger } from '@jujistu/shared/logger/logger';

import { API_TIMEOUT_MS } from './api-config';
import { normalizeHttpError, normalizeNetworkError } from './api-error';
import { hasMockApiResponse, mockApiRequest } from './mock-api';
import { trackApiRequestActivity } from './request-activity';
import { tokenManager } from './token-manager';
import type { TApiRequestOptions } from './types';

const log = createLogger('HttpClient');

type TAccessTokenProvider = () =>
  | string
  | null
  | undefined
  | Promise<string | null | undefined>;

type TUnauthorizedHandlerResult = {
  /** true nếu handler đã khôi phục phiên (vd refresh token xong) và request nên được gửi lại. */
  retry: boolean;
};

type TUnauthorizedHandler = (context: {
  body: unknown;
  method: string;
  status: number;
  url: string;
}) => TUnauthorizedHandlerResult | Promise<TUnauthorizedHandlerResult>;

let accessTokenProvider: TAccessTokenProvider | null = async () =>
  tokenManager.getAccessToken();
let unauthorizedHandler: TUnauthorizedHandler | null = null;

// Header đánh dấu nội bộ (bị gỡ trước khi gửi đi): bỏ qua gắn token / bỏ qua unauthorized handler
export const SKIP_ACCESS_TOKEN_HEADER = 'x-skip-access-token';
export const SKIP_UNAUTHORIZED_HANDLER_HEADER = 'x-skip-unauthorized-handler';

/** Đổi cách lấy access token (mặc định: tokenManager); provider của app dùng để chèn cơ chế auth. */
export function setApiAccessTokenProvider(
  provider: TAccessTokenProvider | null,
): void {
  accessTokenProvider = provider;
}

/** Đăng ký callback chạy khi gặp 401; callback quyết định có retry request hay không (vd sau khi refresh token). */
export function setApiUnauthorizedHandler(
  handler: TUnauthorizedHandler | null,
): void {
  unauthorizedHandler = handler;
}

/** API base URL đã cấu hình, bỏ dấu `/` ở cuối (chuỗi rỗng nếu chưa cấu hình). */
export function getApiBaseUrl(): string {
  return (appConfig.apiBaseUrl ?? '').replace(/\/$/, '');
}

/** Ghép base URL với path; URL http(s) tuyệt đối được giữ nguyên. */
export function buildApiUrl(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path;
  }

  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${baseUrl}${normalizedPath}`;
}

/** Đọc body response: JSON thì parse (lỗi parse -> null), còn lại đọc text; rỗng trả null. */
async function readResponseBody(response: Response): Promise<unknown> {
  const getHeader = response.headers?.get?.bind(response.headers);
  const contentType = getHeader ? getHeader('content-type') ?? '' : '';

  if (
    contentType.includes('application/json') ||
    (!contentType && typeof response.json === 'function')
  ) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  if (typeof response.text === 'function') {
    const text = await response.text();
    return text.length > 0 ? text : null;
  }

  return null;
}

/** Che giá trị header Authorization để log debug không lộ token. */
function sanitizeDebugHeaders(
  headers: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      key.toLowerCase() === 'authorization' ? 'Bearer [REDACTED]' : value,
    ]),
  );
}

/** Nhận diện body FormData (kể cả bản polyfill của React Native) để không stringify thành JSON. */
function isFormDataBody(body: unknown): boolean {
  if (!body || typeof body !== 'object') {
    return false;
  }
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return true;
  }
  return body.constructor?.name === 'FormData' || '_parts' in body;
}

/** Gộp nhiều AbortSignal thành một; signal nào abort trước sẽ abort signal kết quả. */
function combineAbortSignals(
  ...signals: (AbortSignal | undefined | null)[]
): AbortSignal {
  const controller = new AbortController();

  for (const signal of signals) {
    if (!signal) {
      continue;
    }
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), {
      once: true,
    });
  }

  return controller.signal;
}

/**
 * Thực hiện một request: timeout, gắn token, gọi fetch, đổi lỗi thành `AppError`.
 * Gặp 401 thì gọi unauthorized handler; handler báo `retry` thì gửi lại đúng một lần
 * (`retryOnUnauthorized` = false ở lần gửi lại nên không lặp vô hạn).
 */
async function performApiFetch(
  path: string,
  options: TApiRequestOptions,
  retryOnUnauthorized: boolean,
): Promise<unknown> {
  // Tách các option riêng của client khỏi option truyền thẳng cho fetch
  const {
    trackActivity = true,
    timeoutMs = API_TIMEOUT_MS,
    signal: callerSignal,
    ...requestOptions
  } = options;
  const stopTrackingActivity = trackActivity
    ? trackApiRequestActivity()
    : undefined;

  // Timeout được hiện thực bằng AbortController, gộp với signal của nơi gọi (nếu có)
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort(
      new Error(`Request timed out after ${timeoutMs}ms`),
    );
  }, timeoutMs);

  const signal = callerSignal
    ? combineAbortSignals(callerSignal, timeoutController.signal)
    : timeoutController.signal;

  try {
    const baseUrl = getApiBaseUrl();

    // Chưa cấu hình base URL (vd môi trường test) thì dùng response mock cho các path có sẵn mock
    if (!baseUrl && !/^https?:\/\//.test(path) && hasMockApiResponse(path)) {
      const mockResponse = await mockApiRequest(path, options);
      log.debug(`[mock-response] ${options.method ?? 'GET'} ${path}`);
      return mockResponse;
    }

    // Chuẩn bị header và body: object thường -> JSON, FormData giữ nguyên
    const body = options.body;
    const isJsonBody =
      body !== undefined &&
      body !== null &&
      typeof body === 'object' &&
      !isFormDataBody(body);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    // Đọc cờ bỏ qua token/handler từ option hoặc header đánh dấu, rồi lấy access token hiện tại
    // (retry sau 401 chạy lại bước này nên tự dùng token vừa refresh)
    const shouldSkipAccessToken =
      options.skipAuth === true || headers[SKIP_ACCESS_TOKEN_HEADER] === 'true';
    const shouldSkipUnauthorizedHandler =
      headers[SKIP_UNAUTHORIZED_HANDLER_HEADER] === 'true';

    // Nếu không bỏ qua token thì lấy token hiện tại từ provider (mặc định: tokenManager)
    const token = shouldSkipAccessToken ? null : await accessTokenProvider?.();

    if (isJsonBody && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    // Gỡ header đánh dấu nội bộ để không gửi lên server, rồi gắn Bearer token
    delete headers[SKIP_ACCESS_TOKEN_HEADER];
    delete headers[SKIP_UNAUTHORIZED_HANDLER_HEADER];

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // Log debug request; header Authorization luôn bị che trước khi ghi log
    const method = options.method ?? 'GET';
    const url = buildApiUrl(path);

    if (appConfig.enableDebugLogging) {
      log.debug(
        `[request] ${method} ${url}`,
        JSON.stringify(sanitizeDebugHeaders(headers)),
      );
    }

    let requestBody: any;
    if (isJsonBody) {
      requestBody = JSON.stringify(body);
    } else if (body !== null && body !== undefined) {
      requestBody = body;
    }

    // Gọi fetch; lỗi đã là AppError (có `code`) thì ném nguyên, còn lại đổi thành NetworkError
    let response: Response;
    try {
      response = await fetch(url, {
        ...requestOptions,
        body: requestBody,
        headers,
        signal,
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error) {
        throw error;
      }
      throw normalizeNetworkError(error);
    }

    // 204 không có body
    if (response.status === 204) {
      return undefined;
    }

    const responseBody = await readResponseBody(response);

    if (appConfig.enableDebugLogging) {
      log.debug(`[response] ${method} ${url} status=${response.status}`);
    }

    // Lỗi HTTP: với 401, nhờ unauthorized handler khôi phục phiên rồi gửi lại đúng một lần;
    // mọi trường hợp còn lại đổi status + body thành lỗi có kiểu và ném ra
    if (!response.ok) {
      if (
        response.status === 401 &&
        retryOnUnauthorized &&
        !shouldSkipUnauthorizedHandler
      ) {
        log.warn(`[401] Unauthorized on ${method} ${url} — invoking handler`);
        const unauthorizedResult = await unauthorizedHandler?.({
          body: responseBody,
          method,
          status: response.status,
          url,
        });

        if (unauthorizedResult?.retry) {
          log.info(`[401] Retrying ${method} ${url} with refreshed session`);
          return performApiFetch(path, options, false);
        }
      }

      throw normalizeHttpError(response.status, responseBody);
    }

    return responseBody;
  } finally {
    // Dọn timer và báo request đã kết thúc dù thành công hay lỗi
    clearTimeout(timeoutId);
    stopTrackingActivity?.();
  }
}

/** Gửi một API request có kiểu qua HTTP client dùng chung; 401 được retry một lần qua unauthorized handler. */
export async function apiRequest<TResponse>(
  path: string,
  options: TApiRequestOptions = {},
): Promise<TResponse> {
  return performApiFetch(path, options, true) as Promise<TResponse>;
}

/** Các hàm tắt theo HTTP method (get/post/put/patch/delete) bọc quanh `apiRequest`, giữ tương thích code cũ. */
export const apiClient = {
  get: <T>(path: string, options?: TApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: unknown, options?: TApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      body: body as Record<string, unknown>,
      method: 'POST',
    }),

  put: <T>(path: string, body?: unknown, options?: TApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      body: body as Record<string, unknown>,
      method: 'PUT',
    }),

  patch: <T>(path: string, body?: unknown, options?: TApiRequestOptions) =>
    apiRequest<T>(path, {
      ...options,
      body: body as Record<string, unknown>,
      method: 'PATCH',
    }),

  delete: <T>(path: string, options?: TApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
};
