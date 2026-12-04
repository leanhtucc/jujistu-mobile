/**
 * Auth test fixtures (test-only, never imported from src).
 * Flow covered: request-otp -> verify-otp -> login/register -> refresh-token -> me -> logout
 * -> delete-account, plus the error variants of each step.
 * Wire responses use the snake_case ApiEnvelope shape that auth-service normalizes.
 * Not here: UI, hooks or mocks of apiRequest; tests wire those themselves.
 */
import type { ApiEnvelope } from '@jujistu/shared/services/api';
import { ApiError } from '@jujistu/shared/services/api';
import type {
  AuthTokenDataDto,
  OtpChallengeDataDto,
  UserProfileDataDto,
} from '../../../src/features/auth/services/auth-api.types';
import type {
  AuthSession,
  LoginCredentials,
  OtpChallenge,
  RegisterPayload,
  RequestOtpPayload,
  TokenResponse,
  UserProfile,
  VerifyOtpPayload,
} from '../../../src/features/auth/types/auth.types';

/** The only OTP code the mock API accepts. */
export const VALID_OTP_CODE = '123456';
/** A syntactically valid but rejected OTP code. */
export const WRONG_OTP_CODE = '000000';

/** Builds a user profile, overriding any field. */
export function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'usr_fixture_1',
    email: 'athlete@jujistu.app',
    displayName: 'Jujitsu Athlete',
    avatarUrl: 'https://jujistu.app/avatars/athlete.png',
    ...overrides,
  };
}

/** Wraps data in a successful ApiEnvelope. */
export function makeEnvelope<TData>(
  data: TData,
  message = 'OK',
): ApiEnvelope<TData> {
  return { data, message, status: 200, success: true };
}

/** Primary user with an avatar. */
export const USER_PRIMARY: UserProfile = makeUser();
/** Second user, used for account-switch and register flows. */
export const USER_SECONDARY: UserProfile = makeUser({
  id: 'usr_fixture_2',
  email: 'coach@jujistu.app',
  displayName: 'Coach Fixture',
  avatarUrl: 'https://jujistu.app/avatars/coach.png',
});
/** User without an avatar (null, as returned by the mock API). */
export const USER_NO_AVATAR: UserProfile = makeUser({
  id: 'usr_fixture_3',
  email: 'rookie@jujistu.app',
  displayName: 'Rookie Fixture',
  avatarUrl: null,
});

/** Token pair in domain (camelCase) form. */
export const TOKENS: TokenResponse = {
  accessToken: 'fixture-access-token',
  refreshToken: 'fixture-refresh-token',
};
/** Rotated token pair returned by refresh. */
export const TOKENS_REFRESHED: TokenResponse = {
  accessToken: 'fixture-access-token-2',
  refreshToken: 'fixture-refresh-token-2',
};
/** Token pair in wire (snake_case) form. */
export const TOKENS_DTO: AuthTokenDataDto = {
  access_token: TOKENS.accessToken,
  refresh_token: TOKENS.refreshToken,
  expire_in: 3600,
  auth_type: 'Bearer',
};
/** Authenticated session for USER_PRIMARY. */
export const SESSION_PRIMARY: AuthSession = { user: USER_PRIMARY, ...TOKENS };

/** Email payloads and credentials. */
export const REQUEST_OTP_PAYLOAD: RequestOtpPayload = {
  email: USER_PRIMARY.email,
};
/** Password login credentials. */
export const LOGIN_CREDENTIALS: LoginCredentials = {
  email: USER_PRIMARY.email,
  password: 'Fixture-Pass-1!',
};
/** Registration payload for the second user. */
export const REGISTER_PAYLOAD: RegisterPayload = {
  email: USER_SECONDARY.email,
  password: 'Fixture-Pass-2!',
  displayName: USER_SECONDARY.displayName,
};

/** Valid OTP challenge in domain form (30 s matches mock-api). */
export const OTP_CHALLENGE: OtpChallenge = {
  challengeId: 'fixture-otp-challenge',
  expiresInSeconds: 30,
};
/** Challenge about to expire. */
export const OTP_CHALLENGE_NEAR_EXPIRY: OtpChallenge = {
  challengeId: 'fixture-otp-challenge-near-expiry',
  expiresInSeconds: 1,
};
/** Verify payload with the valid code. */
export const VERIFY_OTP_VALID: VerifyOtpPayload = {
  challengeId: OTP_CHALLENGE.challengeId,
  code: VALID_OTP_CODE,
  email: USER_PRIMARY.email,
};
/** Verify payload with a wrong code. */
export const VERIFY_OTP_WRONG: VerifyOtpPayload = {
  ...VERIFY_OTP_VALID,
  code: WRONG_OTP_CODE,
};

/** Wire user DTO (camelCase fields, as mock-api sends them). */
export function makeUserDto(
  user: UserProfile = USER_PRIMARY,
): UserProfileDataDto {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
  };
}

/** Wire envelopes per endpoint. */
export const RESPONSE_REQUEST_OTP: ApiEnvelope<OtpChallengeDataDto> =
  makeEnvelope(
    { challenge_id: OTP_CHALLENGE.challengeId, expires_in: 30 },
    'OTP sent',
  );
/** Request-otp response for a near-expiry challenge. */
export const RESPONSE_REQUEST_OTP_NEAR_EXPIRY: ApiEnvelope<OtpChallengeDataDto> =
  makeEnvelope({
    challenge_id: OTP_CHALLENGE_NEAR_EXPIRY.challengeId,
    expires_in: 1,
  });
/** Session envelope (verify-otp, login, register share this shape). */
export function makeSessionResponse(
  user: UserProfile = USER_PRIMARY,
): ApiEnvelope<AuthTokenDataDto & { user: UserProfileDataDto }> {
  return makeEnvelope({ ...TOKENS_DTO, user: makeUserDto(user) }, 'Success');
}
/** Verify-otp success response. */
export const RESPONSE_VERIFY_OTP = makeSessionResponse();
/** Login success response. */
export const RESPONSE_LOGIN = makeSessionResponse();
/** Register success response (second user). */
export const RESPONSE_REGISTER = makeSessionResponse(USER_SECONDARY);
/** Refresh-token success response. */
export const RESPONSE_REFRESH: ApiEnvelope<AuthTokenDataDto> = makeEnvelope({
  access_token: TOKENS_REFRESHED.accessToken,
  refresh_token: TOKENS_REFRESHED.refreshToken,
});
/** Me response. */
export const RESPONSE_ME = makeEnvelope(makeUserDto(USER_PRIMARY));
/** Me response for a user without avatar, snake_case variant the parser also accepts. */
export const RESPONSE_ME_SNAKE_NO_AVATAR = makeEnvelope({
  id: USER_NO_AVATAR.id,
  email: USER_NO_AVATAR.email,
  display_name: USER_NO_AVATAR.displayName,
});
/** Logout response (data is null). */
export const RESPONSE_LOGOUT: ApiEnvelope<null> = makeEnvelope(
  null,
  'Logged out successfully',
);
/** Delete-account acknowledgement. */
export const RESPONSE_DELETE_ACCOUNT = {
  success: true,
  message: 'Account deletion request received',
};

/** Malformed payloads the parsers must reject. */
export const RESPONSE_MALFORMED_TOKENS = makeEnvelope({
  access_token: '  ',
  refresh_token: 'x',
});
/** Session response lacking a user. */
export const RESPONSE_SESSION_WITHOUT_USER = makeEnvelope(TOKENS_DTO);
/** Challenge with non-numeric expiry. */
export const RESPONSE_MALFORMED_CHALLENGE = makeEnvelope({
  challenge_id: 'c',
  expires_in: 'soon',
});
/** User response with an empty id. */
export const RESPONSE_MALFORMED_USER = makeEnvelope({
  id: '',
  email: 'a@jujistu.app',
  displayName: 'A',
});

/** Mock-api style wrong-OTP failure (plain Error, Vietnamese message). */
export function makeWrongOtpError(): Error {
  return new Error('Mã OTP không đúng hoặc đã hết hạn.');
}
/** Expired OTP rejected by a real backend. */
export function makeExpiredOtpError(): ApiError {
  return new ApiError('OTP expired', 410, { message: 'otp_expired' });
}
/** 401 Unauthorized. */
export function makeUnauthorizedError(): ApiError {
  return new ApiError('Unauthorized', 401, { message: 'unauthorized' });
}
/** 422 validation failure. */
export function makeValidationError(): ApiError {
  return new ApiError('Validation failed', 422, {
    message: 'validation_failed',
  });
}
/** Network failure (status 0 maps to NETWORK_ERROR). */
export function makeNetworkError(): ApiError {
  return new ApiError('Network request failed', 0);
}
