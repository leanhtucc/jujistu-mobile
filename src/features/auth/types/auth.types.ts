/**
 * Authentication contracts and data transfer objects.
 *
 * Backend contract: identity service (email + password, JWT access token and rotating refresh token).
 */

export interface UserProfile {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
  readonly phone?: string | null;
}

export interface AuthSession {
  readonly user: UserProfile;
  readonly accessToken: string;
  readonly refreshToken: string;
}

export type AuthStatus =
  | { status: 'initializing' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: UserProfile };

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface RegisterPayload {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly phone?: string;
}

export interface TokenResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
}
