/**
 * Response mock cho các endpoint auth và system khi chưa cấu hình API base URL (dev/test).
 * http-client gọi file này; không phải dữ liệu production.
 */
import { AUTH_API_PATHS, SYSTEM_API_PATHS } from './paths';
import type { TApiEnvelope } from './schema';
import type { TApiRequestOptions } from './types';

const MOCK_ACCESS_TOKEN = 'jujistu-mock-access-token';
const MOCK_REFRESH_TOKEN = 'jujistu-mock-refresh-token';

// Khớp định dạng wire của identity service (snake_case, không có envelope)
type TMockUserProfile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  status: string;
};

/** Giả lập độ trễ mạng. */
function waitForMockLatency(ms = 120): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** Bọc dữ liệu vào envelope thành công 200. */
function ok<TData>(message: string, data?: TData): TApiEnvelope<TData> {
  return {
    data,
    message,
    status: 200,
    success: true,
  };
}

const MOCK_USER: TMockUserProfile = {
  id: 'us_jujistu_mock_1',
  email: 'athlete@jujistu.app',
  full_name: 'Jujitsu Athlete',
  phone: null,
  status: 'ACTIVE',
};

const MOCK_TOKENS = {
  access_token: MOCK_ACCESS_TOKEN,
  token_type: 'Bearer',
  expires_in: 900,
  refresh_token: MOCK_REFRESH_TOKEN,
  refresh_expires_at: Date.now() + 7 * 24 * 60 * 60 * 1000,
};

/**
 * True khi path có response dựng sẵn (endpoint auth và system). http-client chỉ dùng mock
 * khi chưa cấu hình API base URL.
 */
export function hasMockApiResponse(path: string): boolean {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  switch (normalizedPath) {
    case AUTH_API_PATHS.login:
    case AUTH_API_PATHS.register:
    case AUTH_API_PATHS.refreshToken:
    case AUTH_API_PATHS.me:
    case AUTH_API_PATHS.logout:
    case SYSTEM_API_PATHS.appVersion:
      return true;
    default:
      return false;
  }
}

/** Trả response dựng sẵn cho path sau một độ trễ giả lập. Chỉ là điểm mock, không phải dữ liệu production. */
export async function mockApiRequest<TResponse>(
  path: string,
  options: TApiRequestOptions = {},
): Promise<TResponse> {
  await waitForMockLatency();

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  switch (normalizedPath) {
    case AUTH_API_PATHS.login:
      return MOCK_TOKENS as unknown as TResponse;

    case AUTH_API_PATHS.register: {
      const body = options.body as
        | { email?: string; full_name?: string }
        | undefined;
      return {
        ...MOCK_USER,
        email: body?.email || MOCK_USER.email,
        full_name: body?.full_name || MOCK_USER.full_name,
      } as unknown as TResponse;
    }

    case AUTH_API_PATHS.refreshToken:
      return MOCK_TOKENS as unknown as TResponse;

    case AUTH_API_PATHS.me:
      return MOCK_USER as unknown as TResponse;

    case AUTH_API_PATHS.logout:
      return undefined as unknown as TResponse;

    case SYSTEM_API_PATHS.appVersion:
      return ok('System version', {
        minVersion: '0.0.1',
        latestVersion: '0.0.1',
        updateUrl: null,
      }) as unknown as TResponse;

    default:
      throw new Error(`No mock handler configured for path: ${path}`);
  }
}
