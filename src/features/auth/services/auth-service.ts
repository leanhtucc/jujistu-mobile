import {
  apiRequest,
  AUTH_API_PATHS,
  SKIP_ACCESS_TOKEN_HEADER,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
} from '@jujistu/shared/services/api';

import type {
  LoginCredentials,
  RegisterPayload,
  TokenResponse,
  UserProfile,
} from '../types/auth.types';
import { parseTokenData, parseUserProfile } from './auth-api.types';

export interface ServiceRequestOptions {
  signal?: AbortSignal;
}

/**
 * Exchange a valid refresh token for a fresh token pair.
 * Skips authorization header and 401 interceptor loop.
 */
export async function refreshSession(
  refreshToken: string,
  options?: ServiceRequestOptions,
): Promise<TokenResponse> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.refreshToken, {
    method: 'POST',
    body: { refresh_token: refreshToken },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true',
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
    },
    signal: options?.signal,
  });

  return parseTokenData(response);
}

/**
 * Fetch the authenticated user's profile.
 */
export async function getCurrentUser(
  options?: ServiceRequestOptions,
): Promise<UserProfile> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.me, {
    method: 'GET',
    signal: options?.signal,
  });

  return parseUserProfile(response);
}

/**
 * Revoke the current authenticated session on the server.
 */
export async function logout(options?: ServiceRequestOptions): Promise<void> {
  await apiRequest<void>(AUTH_API_PATHS.logout, {
    method: 'POST',
    signal: options?.signal,
  });
}

/**
 * Account deletion (Luật 91/2025/QH15 Điều 14, NĐ 356/2025 Điều 5) needs a fan-facing
 * backend route that does not exist yet. Fail loudly instead of reporting a fake success.
 */
export async function deleteAccount(): Promise<{
  success: boolean;
  message: string;
}> {
  throw new Error('Account deletion is not available on the backend yet.');
}

/**
 * Email + password login. Returns tokens only; the profile comes from {@link getCurrentUser}
 * once the tokens are stored.
 */
export async function login(
  credentials: LoginCredentials,
  options?: ServiceRequestOptions,
): Promise<TokenResponse> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.login, {
    method: 'POST',
    body: { email: credentials.email, password: credentials.password },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true',
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
    },
    signal: options?.signal,
  });

  return parseTokenData(response);
}

/**
 * Creates a fan account. The backend returns the profile without tokens, so the caller
 * signs in afterwards.
 */
export async function register(
  payload: RegisterPayload,
  options?: ServiceRequestOptions,
): Promise<UserProfile> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.register, {
    method: 'POST',
    body: {
      email: payload.email,
      password: payload.password,
      full_name: payload.fullName,
      ...(payload.phone ? { phone: payload.phone } : {}),
    },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true',
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
    },
    signal: options?.signal,
  });

  return parseUserProfile(response);
}

export const authService = {
  refreshSession,
  getCurrentUser,
  logout,
  deleteAccount,
  login,
  register,
};
