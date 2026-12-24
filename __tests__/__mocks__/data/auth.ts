/**
 * Auth test fixtures (test-only, never imported from src).
 * Flow covered: login -> me -> refresh -> logout, register, and the error variants of each.
 * Wire responses use the identity-service shape (snake_case, no envelope) that
 * auth-service parses.
 * Not here: UI, hooks or mocks of apiRequest; tests wire those themselves.
 */
import { ApiError } from '@jujistu/shared/services/api';
import { normalizeHttpError } from '@jujistu/shared/services/api/api-error';
import type {
  TAuthTokenDataDto,
  TUserProfileDataDto,
} from '../../../src/features/auth/services/auth-api.types';
import type {
  IAuthSession,
  ILoginCredentials,
  IRegisterPayload,
  ITokenResponse,
  IUserProfile,
} from '../../../src/features/auth/types/auth.types';

/** Builds a user profile, overriding any field. */
export function makeUser(overrides: Partial<IUserProfile> = {}): IUserProfile {
  return {
    id: 'us_fixture_1',
    email: 'athlete@jujistu.app',
    displayName: 'Jujitsu Athlete',
    phone: null,
    avatarUrl: null,
    ...overrides,
  };
}

/** Primary user. */
export const USER_PRIMARY: IUserProfile = makeUser();
/** Second user, used for the register flow. */
export const USER_SECONDARY: IUserProfile = makeUser({
  id: 'us_fixture_2',
  email: 'coach@jujistu.app',
  displayName: 'Coach Fixture',
  phone: '0912345678',
});

/** Token pair in domain (camelCase) form. */
export const TOKENS: ITokenResponse = {
  accessToken: 'fixture-access-token',
  refreshToken: 'fixture-refresh-token',
};
/** Rotated token pair returned by refresh. */
export const TOKENS_REFRESHED: ITokenResponse = {
  accessToken: 'fixture-access-token-2',
  refreshToken: 'fixture-refresh-token-2',
};
/** Builds a login/refresh wire response (expires_in 900 s, refresh_expires_at in ms). */
export function makeTokenDto(
  tokens: ITokenResponse = TOKENS,
): TAuthTokenDataDto {
  return {
    access_token: tokens.accessToken,
    token_type: 'Bearer',
    expires_in: 900,
    refresh_token: tokens.refreshToken,
    refresh_expires_at: 1797330657240,
  };
}
/** Authenticated session for USER_PRIMARY. */
export const SESSION_PRIMARY: IAuthSession = { user: USER_PRIMARY, ...TOKENS };

/** Password login credentials. */
export const LOGIN_CREDENTIALS: ILoginCredentials = {
  email: USER_PRIMARY.email,
  password: 'Fixture-Pass-1!',
};
/** Registration payload for the second user. */
export const REGISTER_PAYLOAD: IRegisterPayload = {
  email: USER_SECONDARY.email,
  password: 'Fixture-Pass-2!',
  fullName: USER_SECONDARY.displayName,
  phone: USER_SECONDARY.phone ?? undefined,
};

/** Wire user DTO (`full_name`, as GET /me and register return it). */
export function makeUserDto(
  user: IUserProfile = USER_PRIMARY,
): TUserProfileDataDto {
  return {
    id: user.id,
    email: user.email,
    full_name: user.displayName,
    phone: user.phone ?? null,
    avatar_url: user.avatarUrl ?? null,
    status: 'ACTIVE',
  };
}

/** Malformed payloads the parsers must reject. */
export const RESPONSE_MALFORMED_TOKENS = {
  ...makeTokenDto(),
  access_token: '  ',
};
/** User response with an empty id. */
export const RESPONSE_MALFORMED_USER = { ...makeUserDto(), id: '' };

/** 401 as the HTTP transport throws it: backend code carried as the message. */
export function makeInvalidCredentialsError(): Error {
  return normalizeHttpError(401, { message: 'INVALID_CREDENTIALS' });
}
/** 429 login lock as the HTTP transport throws it. */
export function makeLoginLockedError(): Error {
  return normalizeHttpError(429, { message: 'LOGIN_LOCKED' });
}
/** Network failure (status 0 maps to NETWORK_ERROR). */
export function makeNetworkError(): ApiError {
  return new ApiError('Network request failed', 0);
}
