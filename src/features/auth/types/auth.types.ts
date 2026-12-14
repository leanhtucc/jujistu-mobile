/**
 * Hợp đồng dữ liệu xác thực.
 * Theo identity service của backend (email + mật khẩu, JWT access token và refresh token xoay vòng).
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
