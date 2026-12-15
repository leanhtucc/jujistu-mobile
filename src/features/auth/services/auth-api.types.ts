/**
 * Định dạng dữ liệu auth trên đường truyền (identity service) và ánh xạ sang model của feature.
 * auth-service -> apiRequest -> parse* (file này) -> feature types.
 * Kiểm tra DTO snake_case ở ranh giới; không gọi HTTP ở đây.
 */
import type { ITokenResponse, IUserProfile } from '../types/auth.types';

/** Body của POST /auth/login và /auth/refresh; `refresh_expires_at` là epoch tính bằng mili giây. */
export type TAuthTokenDataDto = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_at: number;
};

/** Body của GET /me và POST /auth/register. */
export type TUserProfileDataDto = {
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

/** Parse response login/refresh thành cặp token mà phiên lưu; thiếu trường thì ném lỗi. */
export function parseTokenData(value: unknown): ITokenResponse {
  if (!isRecord(value)) {
    throw new Error('Malformed token response: expected an object.');
  }

  return {
    accessToken: requireString(value, 'access_token', 'token response'),
    refreshToken: requireString(value, 'refresh_token', 'token response'),
  };
}

/** Parse response /me hoặc register; `full_name` được đổi thành `displayName`. */
export function parseUserProfile(value: unknown): IUserProfile {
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
