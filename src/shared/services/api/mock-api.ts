import { AUTH_API_PATHS, SYSTEM_API_PATHS } from './paths';
import type { ApiEnvelope } from './schema';
import type { ApiRequestOptions } from './types';

const MOCK_ACCESS_TOKEN = 'jujistu-mock-access-token';
const MOCK_REFRESH_TOKEN = 'jujistu-mock-refresh-token';

// Mirrors the identity service wire format (snake_case, no envelope).
type MockUserProfile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  status: string;
};

function waitForMockLatency(ms = 120): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function ok<TData>(message: string, data?: TData): ApiEnvelope<TData> {
  return {
    data,
    message,
    status: 200,
    success: true,
  };
}

const MOCK_USER: MockUserProfile = {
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
 * True when the path has a canned response (auth and system endpoints). http-client uses
 * the mock only when no API base URL is configured.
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

/** Returns the canned response for a path after a simulated latency. Mock seam only, not production data. */
export async function mockApiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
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
