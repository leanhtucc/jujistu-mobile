/**
 * Centralized API endpoint paths dictionary grouped by domain.
 *
 * All network routes in JUJISTU must be referenced from here
 * rather than writing hardcoded path strings in feature services.
 */

export const AUTH_API_PATHS = {
  login: '/api/identity/auth/login',
  register: '/api/identity/auth/register',
  refreshToken: '/api/identity/auth/refresh',
  logout: '/api/identity/auth/logout',
  me: '/api/identity/me',
} as const;

export const USER_API_PATHS = {
  profile: '/api/users/profile',
  updateProfile: '/api/users/profile',
} as const;

export const SYSTEM_API_PATHS = {
  appVersion: '/api/system/app-version',
} as const;
