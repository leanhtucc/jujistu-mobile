/**
 * Auth wire format (identity service) and its mapping to feature models.
 * Flow: auth-service -> apiRequest -> parse* here -> feature types.
 * Responsibility: boundary validation of snake_case DTOs. Not here: HTTP calls.
 */
import type { TokenResponse, UserProfile } from '../types/auth.types';

/** POST /auth/login and /auth/refresh body. `refresh_expires_at` is epoch milliseconds. */
export type AuthTokenDataDto = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_at: number;
};

/** GET /me and POST /auth/register body. */
export type UserProfileDataDto = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  status?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(
  data: Record<string, unknown>,
  key: string,
  what: string,
): string {
  const value = data[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Malformed ${what}: ${key} is missing or empty.`);
  }
  return value;
}

/** Parses a login/refresh response into the token pair the session stores. */
export function parseTokenData(value: unknown): TokenResponse {
  if (!isRecord(value)) {
    throw new Error('Malformed token response: expected an object.');
  }

  return {
    accessToken: requireString(value, 'access_token', 'token response'),
    refreshToken: requireString(value, 'refresh_token', 'token response'),
  };
}

/** Parses a /me or register response; `full_name` becomes `displayName`. */
export function parseUserProfile(value: unknown): UserProfile {
  if (!isRecord(value)) {
    throw new Error('Malformed user profile response: expected an object.');
  }

  return {
    id: requireString(value, 'id', 'user profile'),
    email: requireString(value, 'email', 'user profile'),
    displayName: requireString(value, 'full_name', 'user profile'),
    phone: typeof value.phone === 'string' ? value.phone : null,
  };
}
