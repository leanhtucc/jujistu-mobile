import { AUTH_API_PATHS, SYSTEM_API_PATHS } from './paths';
import type { ApiEnvelope } from './schema';
import type { ApiRequestOptions } from './types';

const MOCK_ACCESS_TOKEN = 'jujistu-mock-access-token';
const MOCK_REFRESH_TOKEN = 'jujistu-mock-refresh-token';

type MockUserProfile = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type MockAuthTokens = {
  access_token: string;
  refresh_token: string;
  expire_in?: number;
  auth_type?: string;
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
  id: 'usr_jujistu_mock_1',
  email: 'athlete@jujistu.app',
  displayName: 'Jujitsu Athlete',
  avatarUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const MOCK_TOKENS: MockAuthTokens = {
  access_token: MOCK_ACCESS_TOKEN,
  refresh_token: MOCK_REFRESH_TOKEN,
  expire_in: 3600,
  auth_type: 'Bearer',
};

/**
 * True when the path has a canned response (auth and system endpoints). http-client uses
 * the mock only when no API base URL is configured.
 */
export function hasMockApiResponse(path: string): boolean {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  switch (normalizedPath) {
    case AUTH_API_PATHS.requestOtp:
    case AUTH_API_PATHS.verifyOtp:
    case AUTH_API_PATHS.login:
    case AUTH_API_PATHS.register:
    case AUTH_API_PATHS.refreshToken:
    case AUTH_API_PATHS.me:
    case AUTH_API_PATHS.logout:
    case AUTH_API_PATHS.deleteAccount:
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
    case AUTH_API_PATHS.requestOtp:
      return ok('OTP sent', {
        challenge_id: 'jujistu-mock-otp-challenge',
        expires_in: 30,
      }) as unknown as TResponse;

    case AUTH_API_PATHS.verifyOtp: {
      const body = options.body as
        | { code?: string; email?: string }
        | undefined;

      if (body?.code !== '123456') {
        throw new Error('Mã OTP không đúng hoặc đã hết hạn.');
      }

      return ok('OTP verified', {
        ...MOCK_TOKENS,
        user: {
          ...MOCK_USER,
          email: body.email || MOCK_USER.email,
        },
      }) as unknown as TResponse;
    }

    case AUTH_API_PATHS.login: {
      const body = options.body as { email?: string } | undefined;
      return ok('Login successful', {
        ...MOCK_TOKENS,
        user: {
          ...MOCK_USER,
          email: body?.email || MOCK_USER.email,
        },
      }) as unknown as TResponse;
    }

    case AUTH_API_PATHS.register: {
      const body = options.body as
        | { email?: string; displayName?: string }
        | undefined;
      return ok('Registration successful', {
        ...MOCK_TOKENS,
        user: {
          ...MOCK_USER,
          email: body?.email || MOCK_USER.email,
          displayName: body?.displayName || MOCK_USER.displayName,
        },
      }) as unknown as TResponse;
    }

    case AUTH_API_PATHS.refreshToken:
      return ok('Tokens refreshed', MOCK_TOKENS) as unknown as TResponse;

    case AUTH_API_PATHS.me:
      return ok('Profile retrieved', MOCK_USER) as unknown as TResponse;

    case AUTH_API_PATHS.logout:
      return ok('Logged out successfully', null) as unknown as TResponse;

    case AUTH_API_PATHS.deleteAccount:
      return ok(
        'Account deletion request received',
        null,
      ) as unknown as TResponse;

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
